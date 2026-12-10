// Copie vault/ -> public/content/ en ne gardant QUE :
//  - les .canvas
//  - les fichiers qu'ils référencent (nodes "file")
//  - les images utilisées dans les cartes texte et dans les notes liées
// Si un chemin ne correspond pas exactement, on retrouve le fichier par son nom
// (comme Obsidian). Génère public/content/manifest.json.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, posix, relative } from 'node:path'

const SRC = 'vault'
const DEST = 'public/content'
const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i

if (!existsSync(SRC)) {
  console.error(`Dossier "${SRC}/" introuvable : copie ton .canvas dedans.`)
  process.exit(1)
}

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue // .obsidian, .git, .trash...
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(relative(SRC, p).replaceAll('\\', '/'))
  }
  return out
}

const all = new Set(walk(SRC))
const byName = new Map()
for (const f of all) {
  const n = basename(f)
  byName.set(n, [...(byName.get(n) ?? []), f])
}

// Doit rester identique à cleanRef() de src/canvas/resolve.ts
function cleanRef(ref) {
  let r = ref.trim().replace(/^<|>$/g, '')
  try {
    r = decodeURIComponent(r)
  } catch {
    // on garde la valeur telle quelle
  }
  return r.split('#')[0].split('|')[0].replace(/^\.\//, '').replace(/^\//, '')
}

function resolve(ref, fromDir = '') {
  const r = cleanRef(ref)
  if (!r || /^[a-z][a-z0-9+.-]*:/i.test(r) || r.startsWith('//')) return undefined
  const rel = posix.join(fromDir, r)
  if (!rel.startsWith('..') && all.has(rel)) return rel
  if (!r.startsWith('..') && all.has(r)) return r
  const hits = byName.get(basename(r))
  if (hits?.length) {
    if (hits.length > 1) {
      console.warn(`⚠ plusieurs fichiers nommés "${basename(r)}", on prend ${hits[0]}`)
    }
    return hits[0]
  }
  return undefined
}

function copy(rel) {
  const to = join(DEST, rel)
  mkdirSync(dirname(to), { recursive: true })
  cpSync(join(SRC, rel), to)
}

rmSync(DEST, { recursive: true, force: true })
mkdirSync(DEST, { recursive: true })

const files = {} // référence écrite dans le canvas/la note -> chemin réel dans vault/
const copied = new Set()

function use(ref, fromDir, where, quiet = false) {
  const hit = resolve(ref, fromDir)
  if (!hit) {
    if (!quiet) console.warn(`⚠ ${where} : fichier introuvable -> ${cleanRef(ref)}`)
    return undefined
  }
  const r = cleanRef(ref)
  files[r] = hit
  files[basename(r)] ??= hit
  if (!copied.has(hit)) {
    copied.add(hit)
    copy(hit)
  }
  return hit
}

function scanImages(text, fromDir, where) {
  for (const m of text.matchAll(/!\[\[([^\]]+)\]\]/g)) {
    if (IMAGE.test(cleanRef(m[1]))) use(m[1], fromDir, where)
  }
  for (const m of text.matchAll(/!\[[^\]]*\]\(\s*(<[^>]+>|[^)\s]+)/g)) {
    if (IMAGE.test(cleanRef(m[1]))) use(m[1], fromDir, where)
  }
}

const canvases = [...all].filter((f) => f.endsWith('.canvas')).sort()

for (const c of canvases) {
  copy(c)
  const data = JSON.parse(readFileSync(join(SRC, c), 'utf8'))
  for (const n of data.nodes ?? []) {
    if (n.type === 'file' && typeof n.file === 'string') {
      const hit = use(n.file, '', c)
      if (hit && hit.endsWith('.md')) {
        scanImages(readFileSync(join(SRC, hit), 'utf8'), posix.dirname(hit), hit)
      }
    } else if (n.type === 'text' && typeof n.text === 'string') {
      scanImages(n.text, '', c)
    }
  }
}

writeFileSync(
  join(DEST, 'manifest.json'),
  JSON.stringify({ canvases, files }, null, 2),
)
writeFileSync(join(DEST, 'previews.json'), '{}\n')

if (canvases.length === 0) console.warn('⚠ Aucun .canvas trouvé dans vault/')
console.log(
  `content: ${canvases.length} canvas, ${copied.size} fichier(s) référencé(s)`,
)
