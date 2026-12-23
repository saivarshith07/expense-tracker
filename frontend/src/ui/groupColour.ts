import type { CSSProperties } from 'react'
import { sortedGroups } from '../domain/summary.ts'
import type { Group } from '../domain/types.ts'

const COLOURS = 7

/** Each group keeps a colour by its place in the list. Sets `--group` for the CSS to use. */
export function groupColour(groups: Group[], id: string): CSSProperties {
  const index = sortedGroups(groups).findIndex((g) => g.id === id)
  return { '--group': `var(--group-${Math.max(index, 0) % COLOURS})` } as CSSProperties
}
