import type { CSSProperties } from 'react'

export function accentStyle(color?: string): CSSProperties | undefined {
  return color ? ({ '--accent': color } as CSSProperties) : undefined
}
