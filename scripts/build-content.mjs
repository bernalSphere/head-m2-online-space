// Copie vault/ -> public/content/ en ne gardant QUE les .canvas
// et les fichiers qu'ils référencent (nodes de type "file").
// Génère aussi public/content/manifest.json.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative } from 'node:path'

const SRC = 'vault'
const DEST = 'public/content'

function findCanvases(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue // .obsidian, .git, .trash...
    const p = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...findCanvases(p))
    else if (entry.name.endsWith('.canvas')) out.push(p)
  }
  return out
}

function copyRel(rel) {
  const to = join(DEST, rel)
  mkdirSync(dirname(to), { recursive: true })
  cpSync(join(SRC, rel), to)
}

if (!existsSync(SRC)) {
  console.error(`Dossier "${SRC}/" introuvable : copie ton .canvas dedans.`)
  process.exit(1)
}

rmSync(DEST, { recursive: true, force: true })
mkdirSync(DEST, { recursive: true })

const canvases = findCanvases(SRC)
  .map((p) => relative(SRC, p).replaceAll('\\', '/'))
  .sort()

const copied = new Set()
for (const rel of canvases) {
  copyRel(rel)
  const data = JSON.parse(readFileSync(join(SRC, rel), 'utf8'))
  for (const node of data.nodes ?? []) {
    if (node.type !== 'file' || typeof node.file !== 'string') continue
    const f = node.file
    if (f.split('/').includes('..') || copied.has(f)) continue
    if (!existsSync(join(SRC, f))) {
      console.warn(`⚠ ${rel} : fichier référencé introuvable -> ${f}`)
      continue
    }
    copyRel(f)
    copied.add(f)
  }
}

writeFileSync(
  join(DEST, 'manifest.json'),
  JSON.stringify({ canvases }, null, 2),
)

if (canvases.length === 0) console.warn('⚠ Aucun .canvas trouvé dans vault/')
console.log(
  `content: ${canvases.length} canvas, ${copied.size} fichier(s) référencé(s)`,
)
