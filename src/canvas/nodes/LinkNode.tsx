import type { Node, NodeProps } from '@xyflow/react'
import { Handles } from '../Handles'
import { accentStyle } from '../style'

export type LinkData = { url: string; color?: string }

function safeUrl(url: string): string | undefined {
  try {
    const u = new URL(url)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : undefined
  } catch {
    return undefined
  }
}

export function LinkNode({ data }: NodeProps<Node<LinkData>>) {
  const href = safeUrl(data.url)
  return (
    <>
      <Handles />
      <div className="card" style={accentStyle(data.color)}>
        <div className="card-title">Lien</div>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {href}
          </a>
        ) : (
          <span className="muted">{data.url}</span>
        )}
      </div>
    </>
  )
}
