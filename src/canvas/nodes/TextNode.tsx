import type { Node, NodeProps } from '@xyflow/react'
import { Handles } from '../Handles'
import { Md } from '../Md'
import { accentStyle } from '../style'

export type TextData = { text: string; color?: string }

export function TextNode({ data }: NodeProps<Node<TextData>>) {
  return (
    <>
      <Handles />
      <div className="card" style={accentStyle(data.color)}>
        <Md source={data.text} />
      </div>
    </>
  )
}
