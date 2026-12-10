import type { Node, NodeProps } from '@xyflow/react'
import { Handles } from '../Handles'
import { accentStyle } from '../style'
import type { LinkPreview } from '../types'

export type LinkData = {
  url: string
  color?: string
  preview?: LinkPreview
}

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
  const preview = data.preview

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
      <div className="card card--link" style={accentStyle(data.color)}>
        <a
          className="link-header"
          href={u.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {u.hostname.replace(/^www\./, '')}
        </a>
        {preview?.image && (
          <a
            className="link-image"
            href={u.href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
          >
            <img src={preview.image} alt="" loading="lazy" referrerPolicy="no-referrer" />
          </a>
        )}
        <div className="link-content">
          <div className="link-title">{preview?.title ?? u.hostname}</div>
          {preview?.description ? (
            <p className="link-description">{preview.description}</p>
          ) : (
            <p className="link-description muted">
              Aperçu indisponible. Cliquez sur le nom du site pour l’ouvrir.
            </p>
          )}
        </div>
      </div>
    </>
  )
}
