import { useSyncExternalStore } from 'react'

/** The little red numbers in the sidebar. The notification bell already fetches them (`menu_counts`); it drops them here and the sidebar reads them. */
let counts: Record<string, number> = {}
const listeners = new Set<() => void>()

export function setMenuCounts(next: Record<string, number> | undefined) {
  const n = next ?? {}
  if (JSON.stringify(n) === JSON.stringify(counts)) return
  counts = n
  listeners.forEach((l) => l())
}
export const useMenuCounts = () => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => counts)
