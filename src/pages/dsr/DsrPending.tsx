import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CheckIcon, ClipboardIcon, SearchIcon, XIcon } from '@/components/ui/icons'
import { BulkDialog } from '@/components/bulk/BulkDialog'
import { api } from '@/lib/api'
import { WaitingOn } from '@/components/shared/WaitingOn'
import { fmtClock, fmtDate } from '@/lib/format'
import { money } from './ExpenseTable'
import { DsrActionDialog, type DsrAction } from './DsrDialogs'
import { DsrTabs } from './DsrTabs'
import type { DsrPending as Pending, PendingItem, PendingRow } from './types'

const typeLabel = (t: string) => (t === 'outdoor' ? 'Outdoor' : 'Indoor')
const time = (r: PendingItem) => (r.start_time && r.end_time ? `${fmtClock(r.start_time)} - ${fmtClock(r.end_time)} · ` : '')

export default function DsrPending({ onTab }: { onTab: (key: string) => void }) {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<Pending | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [bulk, setBulk] = useState<'approve' | 'reject' | null>(null)
  const [one, setOne] = useState<DsrAction | null>(null)
  const [bulkIds, setBulkIds] = useState<number[]>([])
  const latest = useRef(0)

  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<Pending>(`/api/app/dsr/pending/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError(''); setPicked(new Set()) } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load the pending list.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])

  const set = (changes: Record<string, string>, keepPage = false) => {
    const next = new URLSearchParams(sp)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!keepPage) next.delete('page')
    setSp(next, { replace: true })
  }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  // only DSRs can be ticked for bulk; expense reports are approved one at a time (as in the classic page)
  const idsOf = (r: PendingRow) => (r.kind === 'group' ? r.ids : r.kind === 'dsr' ? [r.id] : [])
  const pageIds = (data?.items ?? []).flatMap(idsOf)
  const allTicked = pageIds.length > 0 && pageIds.every((i) => picked.has(i))
  const toggle = (ids: number[]) => setPicked((s) => {
    const n = new Set(s)
    const on = ids.every((i) => n.has(i))
    ids.forEach((i) => (on ? n.delete(i) : n.add(i)))
    return n
  })

  async function selectEvery() {
    const r = await api<{ ids: number[] }>(`/daily-service-reports/pending-ids/${sp.get('q') ? `?q=${encodeURIComponent(sp.get('q')!)}` : ''}`)
    setPicked(new Set(r.ids))
  }
  const startBulk = (kind: 'approve' | 'reject', ids: number[]) => { setBulkIds(ids); setBulk(kind) }
  const canBulk = data?.can_bulk ?? false

  return (
    <>
      <Card className="mb-4 p-4">
        <div className="grid gap-1.5">
          <label htmlFor="pending-search" className="text-[13px] font-medium">Search</label>
          <Input id="pending-search" leftIcon={<SearchIcon />} placeholder="Employee or task…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </Card>
      {data && <DsrTabs tabs={data.tabs} value="pending" onChange={onTab} />}
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <p className="mb-3 text-xs text-muted-foreground">DSRs and expense reports waiting for your decision.</p>

      {canBulk && picked.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border bg-accent px-3 py-2">
          <span className="text-[13px] font-medium">{picked.size} selected</span>
          <Button size="sm" onClick={() => startBulk('approve', [...picked])}>Approve</Button>
          <Button size="sm" variant="destructive" onClick={() => startBulk('reject', [...picked])}>Reject</Button>
          {data && picked.size < data.total_dsrs && <Button size="sm" variant="outline" onClick={() => void selectEvery()}>Select all {data.total_dsrs}</Button>}
          <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>Clear</Button>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        {loading && !data ? (
          <div className="grid gap-2 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : data && data.items.length === 0 ? (
          <div className="p-6"><EmptyState icon={<ClipboardIcon />} title="Nothing is waiting for your approval." /></div>
        ) : data ? (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <Table>
              <TableHeader>
                <TableRow>
                  {canBulk && <TableHead className="w-10"><Checkbox aria-label="Select all on this page" checked={allTicked} onCheckedChange={(c) => setPicked(c ? new Set([...picked, ...pageIds]) : new Set([...picked].filter((i) => !pageIds.includes(i))))} /></TableHead>}
                  <TableHead>Date</TableHead><TableHead>Employee</TableHead><TableHead>Type</TableHead><TableHead>Details</TableHead><TableHead>Waiting for</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((r) => {
                  const ids = idsOf(r)
                  return (
                    <TableRow key={ids.join('-')}>
                      {canBulk && <TableCell>{ids.length > 0 && <Checkbox aria-label="Select" checked={ids.every((i) => picked.has(i))} onCheckedChange={() => toggle(ids)} />}</TableCell>}
                      <TableCell className="whitespace-nowrap font-medium">{fmtDate(r.date)}</TableCell>
                      <TableCell><div className="font-medium">{r.employee.name}</div><div className="text-xs text-muted-foreground">{r.employee.emp_id || 'Staff'}</div></TableCell>
                      {r.kind === 'group' ? (
                        <>
                          <TableCell>{r.types.map((t) => <Badge key={t} className="mr-1">{typeLabel(t)}</Badge>)}</TableCell>
                          <TableCell>
                            <div className="font-medium">{r.count} DSRs · {r.total_hours_text}</div>
                            <ul className="mt-1 grid gap-0.5 text-xs text-muted-foreground">
                              {r.reports.map((x) => <li key={x.id}>{time(x)}{x.detail}</li>)}
                            </ul>
                          </TableCell>
                          <TableCell>{[...new Map(r.reports.map((x) => [x.current_level, x.waiting_on])).values()].map((w) => w && <WaitingOn key={w.level} prefix="" on={w} />)}</TableCell>
                          <TableCell className="whitespace-nowrap text-right">
                            <Button size="xs" variant="ghost" title="Approve all" onClick={() => startBulk('approve', r.ids)}><CheckIcon /> Approve all</Button>
                            <Button size="xs" variant="ghost" title="Reject all" onClick={() => startBulk('reject', r.ids)}><XIcon /> Reject all</Button>
                          </TableCell>
                        </>
                      ) : r.kind === 'expense' ? (
                        <>
                          <TableCell><Badge variant="info">Expense</Badge></TableCell>
                          <TableCell>{r.detail}<div className="text-xs text-muted-foreground">₹ {money(r.amount)}</div></TableCell>
                          <TableCell><WaitingOn prefix="" on={r.waiting_on ?? { level: r.current_level, names: [] }} /></TableCell>
                          <TableCell className="whitespace-nowrap text-right">
                            <Button size="xs" variant="ghost" onClick={() => setOne({ kind: 'approve', id: r.id, name: r.employee.name, date: r.date, expense: true })}><CheckIcon /> Approve</Button>
                            <Button size="xs" variant="ghost" onClick={() => setOne({ kind: 'reject', id: r.id, name: r.employee.name, date: r.date, expense: true })}><XIcon /> Reject</Button>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell><Badge>{typeLabel(r.dsr_type)}</Badge></TableCell>
                          <TableCell>{time(r)}{r.detail}<div className="text-xs text-muted-foreground">{r.hours_text}</div></TableCell>
                          <TableCell><WaitingOn prefix="" on={r.waiting_on ?? { level: r.current_level, names: [] }} /></TableCell>
                          <TableCell className="whitespace-nowrap text-right">
                            <Button size="xs" variant="ghost" onClick={() => setOne({ kind: 'approve', id: r.id, name: r.employee.name, date: r.date })}><CheckIcon /> Approve</Button>
                            <Button size="xs" variant="ghost" onClick={() => setOne({ kind: 'reject', id: r.id, name: r.employee.name, date: r.date })}><XIcon /> Reject</Button>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                <span>Rows per page</span>
                <Select value={String(data.page.per_page)} onValueChange={(v) => set({ per_page: v })}>
                  <SelectTrigger aria-label="Rows per page" className="h-8 w-20"><SelectValue /></SelectTrigger>
                  <SelectContent>{data.page.per_page_choices.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                </Select>
                <span>{data.total_waiting} waiting</span>
              </div>
              {data.page.num_pages > 1 && <Pagination page={data.page.number} pageCount={data.page.num_pages} onPageChange={(p) => set({ page: String(p) }, true)} />}
            </div>
          </div>
        ) : null}
      </Card>

      {one && <DsrActionDialog action={one} onClose={(changed) => { setOne(null); if (changed) load() }} />}
      {bulk && <BulkDialog kind={bulk} ids={bulkIds} base="/daily-service-reports" noun="DSR" onClose={(changed) => { setBulk(null); if (changed) load() }} />}
    </>
  )
}
