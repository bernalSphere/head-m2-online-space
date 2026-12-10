import { contentUrl } from './url'

// Table "référence écrite dans le canvas -> chemin réel", fournie par manifest.json
let files: Record<string, string> = {}

export function setFiles(map?: Record<string, string>): void {
  files = map ?? {}
}

// Doit rester identique à cleanRef() de scripts/build-content.mjs
function cleanRef(ref: string): string {
  let r = ref.trim().replace(/^<|>$/g, '')
  try {
    r = decodeURIComponent(r)
  } catch {
    // on garde la valeur telle quelle
  }
  return r.split('#')[0].split('|')[0].replace(/^\.\//, '').replace(/^\//, '')
}

/** URL publique d'un fichier du vault, retrouvé par chemin ou, à défaut, par nom. */
export function resolveUrl(ref: string): string {
  const r = cleanRef(ref)
  const name = r.split('/').pop() ?? r
  return contentUrl(files[r] ?? files[name] ?? r)
}
