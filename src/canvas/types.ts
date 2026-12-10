export type Side = 'top' | 'right' | 'bottom' | 'left'

type Base = {
  id: string
  x: number
  y: number
  width: number
  height: number
  color?: string
}

export type CanvasNode =
  | (Base & { type: 'text'; text: string })
  | (Base & { type: 'file'; file: string; subpath?: string })
  | (Base & { type: 'link'; url: string })
  | (Base & { type: 'group'; label?: string })

export type CanvasEdge = {
  id: string
  fromNode: string
  fromSide?: Side
  fromEnd?: 'none' | 'arrow'
  toNode: string
  toSide?: Side
  toEnd?: 'none' | 'arrow'
  color?: string
  label?: string
}

export type LinkPreview = {
  title?: string
  description?: string
  image?: string
}

export type CanvasData = {
  nodes?: CanvasNode[]
  edges?: CanvasEdge[]
}
