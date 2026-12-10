import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const CONTENT = 'public/content'
const MAX_HTML_BYTES = 1024 * 1024
const MAX_REDIRECTS = 4
const TIMEOUT_MS = 10_000

function publicUrl(value, base) {
  try {
    const url = new URL(value, base)
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.hostname === 'localhost' ||
      url.hostname.endsWith('.localhost') ||
      url.hostname.endsWith('.local') ||
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname) ||
      url.hostname.startsWith('[')
    ) {
      return undefined
    }
    return url
  } catch {
    return undefined
  }
}

function decodeHtml(value) {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const codePoint = Number.parseInt(hex, 16)
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : ''
    })
    .replace(/&#(\d+);?/g, (_, decimal) => {
      const codePoint = Number.parseInt(decimal, 10)
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : ''
    })
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/gi, (entity) => {
      const values = {
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&apos;': "'",
        '&nbsp;': ' ',
      }
      return values[entity.toLowerCase()] ?? entity
    })
}

function cleanText(value) {
  return decodeHtml(value.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim()
}

function attributes(tag) {
  const result = {}
  for (const match of tag.matchAll(
    /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
  )) {
    result[match[1].toLowerCase()] = decodeHtml(
      match[2] ?? match[3] ?? match[4] ?? '',
    )
  }
  return result
}

function readPreview(html, pageUrl) {
  let title
  let description
  let image

  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(match[0])
    const key = (attrs.property ?? attrs.name ?? '').toLowerCase()
    const value = attrs.content?.trim()
    if (!value) continue
    if (!title && ['og:title', 'twitter:title'].includes(key)) title = value
    if (
      !description &&
      ['og:description', 'twitter:description', 'description'].includes(key)
    ) {
      description = value
    }
    if (
      !image &&
      ['og:image', 'og:image:url', 'twitter:image'].includes(key)
    ) {
      image = publicUrl(value, pageUrl)?.href
    }
  }

  if (!title) {
    const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)
    if (match) title = cleanText(match[1])
  }

  const preview = {}
  if (title) preview.title = cleanText(title)
  if (description) preview.description = cleanText(description)
  if (image) preview.image = image
  return preview
}

async function readHtml(url) {
  let current = url
  for (let redirects = 0; ; redirects++) {
    const response = await fetch(current, {
      headers: { accept: 'text/html,application/xhtml+xml' },
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    if (response.status >= 300 && response.status < 400) {
      if (redirects >= MAX_REDIRECTS) throw new Error('too many redirects')
      const location = response.headers.get('location')
      const next = location ? publicUrl(location, current) : undefined
      if (!next) throw new Error('unsafe redirect')
      current = next
      continue
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    if (!response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('not HTML')
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error('empty response')
    const chunks = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_HTML_BYTES) {
        await reader.cancel()
        throw new Error('HTML exceeds size limit')
      }
      chunks.push(value)
    }

    const html = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) {
      html.set(chunk, offset)
      offset += chunk.byteLength
    }
    return { html: new TextDecoder().decode(html), url: current }
  }
}

const manifest = JSON.parse(
  readFileSync(join(CONTENT, 'manifest.json'), 'utf8'),
)
const urls = new Set()
for (const canvas of manifest.canvases ?? []) {
  const data = JSON.parse(readFileSync(join(CONTENT, canvas), 'utf8'))
  for (const node of data.nodes ?? []) {
    if (node.type !== 'link' || typeof node.url !== 'string') continue
    const url = publicUrl(node.url)
    if (url) urls.add(url.href)
  }
}

const previews = {}
const uniqueUrls = [...urls]
for (let index = 0; index < uniqueUrls.length; index += 4) {
  await Promise.all(
    uniqueUrls.slice(index, index + 4).map(async (href) => {
      const url = new URL(href)
      try {
        const { html, url: finalUrl } = await readHtml(url)
        const preview = readPreview(html, finalUrl)
        if (Object.keys(preview).length) previews[href] = preview
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error)
        console.warn(`⚠ Aperçu indisponible pour ${url.hostname}: ${reason}`)
      }
    }),
  )
}

writeFileSync(
  join(CONTENT, 'previews.json'),
  JSON.stringify(previews, null, 2),
)
console.log(`previews: ${Object.keys(previews).length}/${urls.size} URL(s)`)
