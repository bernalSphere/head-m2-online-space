import { useEffect, useState } from 'react'
import type { Node, NodeProps } from '@xyflow/react'
import { Handles } from '../Handles'
import { Md } from '../Md'
import { resolveUrl } from '../resolve'
import { accentStyle } from '../style'

export type FileData = { file: string; color?: string }

const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i
const MARKDOWN = /\.md$/i

export function FileNode({ data }: NodeProps<Node<FileData>>) {
  const { file, color } = data
  const url = resolveUrl(file)
  const isImage = IMAGE.test(file)
  const isMd = MARKDOWN.test(file)
  const name = file.split('/').pop() ?? file

  const [result, setResult] = useState<{ file: string; text?: string }>()

  useEffect(() => {
    if (!isMd) return
    let cancelled = false
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.text()
      })
      .then((text) => {
        if (!cancelled) setResult({ file, text })
      })
      .catch(() => {
        if (!cancelled) setResult({ file })
      })
    return () => {
      cancelled = true
    }
  }, [file, url, isMd])

  if (isImage) {
    return (
      <>
        <Handles />
        <div className="card card--image" style={accentStyle(color)}>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <img src={url} alt={name} />
          </a>
        </div>
      </>
    )
  }

  let body
  if (isMd) {
    if (!result || result.file !== file) {
      body = <p className="muted">Chargement…</p>
    } else if (result.text === undefined) {
      body = <p className="muted">Note introuvable : {file}</p>
    } else {
      body = <Md source={result.text} />
    }
  } else {
    body = (
      <a href={url} target="_blank" rel="noopener noreferrer">
        {name}
      </a>
    )
  }

  return (
    <>
      <Handles />
      <div className="card" style={accentStyle(color)}>
        <div className="card-title">{name}</div>
        {body}
      </div>
    </>
  )
}
