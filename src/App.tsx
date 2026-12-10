import { useEffect, useState } from 'react'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { toFlow } from './canvas/convert'
import type { CanvasData, LinkPreview } from './canvas/types'
import { contentUrl } from './canvas/url'
import { FileNode } from './canvas/nodes/FileNode'
import { GroupNode } from './canvas/nodes/GroupNode'
import { LinkNode } from './canvas/nodes/LinkNode'
import { TextNode } from './canvas/nodes/TextNode'
import { setFiles } from './canvas/resolve'

const nodeTypes = {
  text: TextNode,
  file: FileNode,
  link: LinkNode,
  group: GroupNode,
} as unknown as NodeTypes

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; nodes: Node[]; edges: Edge[] }

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${url} : HTTP ${r.status}`)
  return (await r.json()) as T
}

export default function App() {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    async function load() {
      const [manifest, previews] = await Promise.all([
        getJson<{
          canvases: string[]
          files?: Record<string, string>
        }>(contentUrl('manifest.json')),
        getJson<Record<string, LinkPreview>>(contentUrl('previews.json')),
      ])
      setFiles(manifest.files)
      // ?canvas=dossier/mon.canvas pour choisir un canvas, sinon le premier
      const wanted = new URLSearchParams(window.location.search).get('canvas')
      const path =
        wanted && manifest.canvases.includes(wanted)
          ? wanted
          : manifest.canvases[0]
      if (!path) throw new Error('Aucun fichier .canvas trouvé dans vault/')
      const data = await getJson<CanvasData>(contentUrl(path))
      if (!cancelled) setState({ status: 'ready', ...toFlow(data, previews) })
    }

    load().catch((e: unknown) => {
      if (!cancelled)
        setState({
          status: 'error',
          message: e instanceof Error ? e.message : String(e),
        })
    })

    return () => {
      cancelled = true
    }
  }, [])

  if (state.status === 'loading') return <p className="status">Chargement…</p>
  if (state.status === 'error')
    return <p className="status">Erreur : {state.message}</p>

  return (
    <ReactFlow
      nodes={state.nodes}
      edges={state.edges}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      nodesFocusable={false}
      edgesFocusable={false}
      fitView
      minZoom={0.05}
      maxZoom={2}
    >
      <Background color="#d0d0d6" />
      <Controls showInteractive={false} />
      <MiniMap pannable zoomable />
    </ReactFlow>
  )
}
