import type { Node, NodeProps } from '@xyflow/react'
import { Handles } from '../Handles'
import { accentStyle } from '../style'

export type LinkData = { url: string; color?: string }

function parse(url: string): URL | undefined {
  try {
    const u = new URL(url)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u : undefined
  } catch {
    return undefined
  }
}

export function LinkNode({ data }: NodeProps<Node<LinkData>>) {
  const u = parse(data.url)

  if (!u) {
    return (
      <>
        <Handles />
        <div className="card" style={accentStyle(data.color)}>
          <div className="card-title">Lien</div>
          <span className="muted">{data.url}</span>
        </div>
      </>
    )
  }

  return (
    <>
      <Handles />
      <a
        className="card card--link"
        style={accentStyle(data.color)}
        href={u.href}
        target="_blank"
        rel="noopener noreferrer"
      >
        <div className="card-title">{u.hostname.replace(/^www\./, '')}</div>
        <div className="link-url">{u.href}</div>
      </a>
    </>
  )
}
