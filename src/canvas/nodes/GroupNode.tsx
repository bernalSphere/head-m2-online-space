import type { Node, NodeProps } from '@xyflow/react'
import { Handles } from '../Handles'
import { accentStyle } from '../style'

export type GroupData = { label?: string; color?: string }

export function GroupNode({ data }: NodeProps<Node<GroupData>>) {
  return (
    <>
      <Handles />
      <div className="group" style={accentStyle(data.color)}>
        {data.label && <div className="group-label">{data.label}</div>}
      </div>
    </>
  )
}
