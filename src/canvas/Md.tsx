import ReactMarkdown from 'react-markdown'

function clean(source: string): string {
  return source
    // front matter YAML
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
    // [[note|alias]], [[note#titre]], ![[embed]] -> texte simple
    .replace(
      /!?\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g,
      (_m, name: string, alias?: string) => alias || name,
    )
}

export function Md({ source }: { source: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        components={{
          a: ({ node: _node, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer" />
          ),
        }}
      >
        {clean(source)}
      </ReactMarkdown>
    </div>
  )
}
