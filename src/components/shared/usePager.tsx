import { useEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const SIZES = [25, 50, 100, 200]

/**
 * Pages a list that is already in the browser (reports, where sorting, charts and totals must see every row).
 * `start`/`end` slice the rows; `bar` is the footer (rows per page, "1–50 of 4,404", page buttons; hidden when everything fits).
 * While printing, start/end cover every row, so a printed report is complete.
 */
export function usePager(total: number, initial = 50) {
  const [size, setSize] = useState(initial)
  const [page, setPage] = useState(1)
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    const on = () => flushSync(() => setPrinting(true)), off = () => setPrinting(false)
    window.addEventListener('beforeprint', on); window.addEventListener('afterprint', off)
    return () => { window.removeEventListener('beforeprint', on); window.removeEventListener('afterprint', off) }
  }, [])
  const pageCount = Math.max(1, Math.ceil(total / size))
  const cur = Math.min(page, pageCount)
  const start = printing ? 0 : (cur - 1) * size
  const end = printing ? total : Math.min(cur * size, total)
  const bar: ReactNode = total > SIZES[0] ? (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 print:hidden">
      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <span>Rows per page</span>
        <Select value={String(size)} onValueChange={(v) => { setSize(Number(v)); setPage(1) }}>
          <SelectTrigger aria-label="Rows per page" className="h-8 w-20"><SelectValue /></SelectTrigger>
          <SelectContent>{SIZES.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
        </Select>
        <span>{start + 1}–{end} of {total.toLocaleString('en-IN')}</span>
      </div>
      {pageCount > 1 && <Pagination page={cur} pageCount={pageCount} onPageChange={setPage} />}
    </div>
  ) : null
  return { start, end, bar, setPage }
}
