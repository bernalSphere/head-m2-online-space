import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { resolveUrl } from './resolve'

const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i
const CONTENT_PREFIX = import.meta.env.BASE_URL + 'content/'

function clean(source: string): string {
  return (
    source
      // front matter YAML
      .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
      // ![[image.png|300]] -> vraie image ; autres embeds -> texte simple
      .replace(/!\[\[([^\]]+)\]\]/g, (_m, inner: string) => {
        const target = inner.split('|')[0] ?? ''
        const ref = target.split('#')[0] ?? ''
        return IMAGE.test(ref) ? `![${ref}](<${resolveUrl(ref)}>)` : ref
      })
      // [[note]], [[note|alias]], [[note#titre]] -> texte simple
      .replace(
        /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g,
        (_m, name: string, alias?: string) => alias || name,
      )
  )
}

export function Md({ source }: { source: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer" />
          ),
          img: ({ node: _node, src, alt }) => {
            const s = typeof src === 'string' ? src : ''
            const url =
              /^(https?:|data:)/i.test(s) || s.startsWith(CONTENT_PREFIX)
                ? s
                : resolveUrl(s)
            return <img src={url} alt={alt ?? ''} loading="lazy" />
          },
        }}
      >
        {clean(source)}
      </ReactMarkdown>
    </div>
  )
}
