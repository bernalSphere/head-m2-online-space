import { Handle, Position } from '@xyflow/react'

const SIDES = [
  ['top', Position.Top],
  ['right', Position.Right],
  ['bottom', Position.Bottom],
  ['left', Position.Left],
] as const

/** Points d'ancrage invisibles (un "source" et un "target" par côté) pour les flèches. */
export function Handles() {
  return (
    <>
      {SIDES.flatMap(([name, position]) => [
        <Handle
          key={`${name}-s`}
          id={`${name}-source`}
          type="source"
          position={position}
          isConnectable={false}
        />,
        <Handle
          key={`${name}-t`}
          id={`${name}-target`}
          type="target"
          position={position}
          isConnectable={false}
        />,
      ])}
    </>
  )
}
