import { MarkerType, type Edge, type Node } from '@xyflow/react'
import type { CanvasData, CanvasNode, LinkPreview } from './types'

// Couleurs prédéfinies d'Obsidian : "1" à "6"
const PRESETS: Record<string, string> = {
  '1': '#fb464c', // rouge
  '2': '#e9973f', // orange
  '3': '#e0de71', // jaune
  '4': '#44cf6e', // vert
  '5': '#53dfdd', // cyan
  '6': '#a882ff', // violet
}

export function resolveColor(color?: string): string | undefined {
  if (!color) return undefined
  if (PRESETS[color]) return PRESETS[color]
  return /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : undefined
}

function toData(
  n: CanvasNode,
  previews: Record<string, LinkPreview>,
): Record<string, unknown> {
  const color = resolveColor(n.color)
  switch (n.type) {
    case 'text':
      return { text: n.text, color }
    case 'file':
      return { file: n.file, color }
    case 'link': {
      let url = n.url
      try {
        url = new URL(n.url).href
      } catch {
        // Keep invalid URLs unchanged so LinkNode can display its fallback.
      }
      return { url: n.url, color, preview: previews[url] }
    }
    case 'group':
      return { label: n.label, color }
  }
}

export function toFlow(
  data: CanvasData,
  previews: Record<string, LinkPreview> = {},
): { nodes: Node[]; edges: Edge[] } {
  const raw = data.nodes ?? []
  // Les groupes d'abord : ils sont dessinés derrière le reste.
  const ordered = [
    ...raw.filter((n) => n.type === 'group'),
    ...raw.filter((n) => n.type !== 'group'),
  ]

  const nodes: Node[] = ordered.map((n) => ({
    id: n.id,
    type: n.type,
    position: { x: n.x, y: n.y },
    width: n.width,
    height: n.height,
    data: toData(n, previews),
    draggable: false,
    selectable: false,
    connectable: false,
  }))

  const edges: Edge[] = (data.edges ?? []).map((e) => {
    const color = resolveColor(e.color)
    return {
      id: e.id,
      source: e.fromNode,
      target: e.toNode,
      sourceHandle: e.fromSide ? `${e.fromSide}-source` : undefined,
      targetHandle: e.toSide ? `${e.toSide}-target` : undefined,
      label: e.label,
      style: color ? { stroke: color } : undefined,
      markerEnd:
        (e.toEnd ?? 'arrow') === 'arrow'
          ? { type: MarkerType.ArrowClosed, color }
          : undefined,
      markerStart:
        e.fromEnd === 'arrow'
          ? { type: MarkerType.ArrowClosed, color }
          : undefined,
      selectable: false,
      focusable: false,
    }
  })

  return { nodes, edges }
}
