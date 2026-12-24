import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

/** Loads a list endpoint once and picks the row whose id is in the address (the edit pages need the saved values). */
export function useRow<L extends { rows: { id: number }[] }>(path: string, id?: string) {
  const [list, setList] = useState<L | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<L>(path).then(setList).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [path])
  const row: L['rows'][number] | null = id && list ? list.rows.find((r) => String(r.id) === id) ?? null : null
  return { list, row, error, missing: !!id && !!list && !row }
}
