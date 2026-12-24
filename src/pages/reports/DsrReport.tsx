import { KpiStrip, PrintHead, usePager, type Kpi, type PrintInfo } from '@/components/shared'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, PrinterIcon, SearchIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Segmented } from '@/components/ui/segmented'
import { ReportRail } from './ReportRail'
import { DetailSheet } from './ReportPage'

interface Row {
  id: number; name: string; emp_id: string; department: string; dsrs: number; days_submitted: number; days_missed: number
  hours: number; indoor: number; outdoor: number; pending: number; rejected: number; rate: number | null; last: string | null
  cells: [number, string, number][]
}
interface Data {
  month: { label: string; value: string; prev: string; next: string | null; is_current: boolean }
  filters: { q: string; show: string; department: string; dsr_type: string }
  departments: { id: number; name: string }[]
  totals: { dsrs: number; days_submitted: number; days_missed: number; people_submitted: number; people_none: number; hours: number; pending: number; rejected: number; rate: number | null }
  kpis: Kpi[]
  print: PrintInfo
  rows: Row[]
}
const ALL = 'all'
const TYPES = [['all', 'Indoor + Outdoor'], ['indoor', 'Indoor'], ['outdoor', 'Outdoor']]
const SHOW = [['all', 'Everyone'], ['submitted', 'Submitted'], ['none', 'No DSR']]

export default function DsrReport() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [open, setOpen] = useState<{ key: string; focus: string } | null>(null)
  const [view, setView] = useState<'summary' | 'days'>('summary')
  const [sort, setSort] = useState<{ key: keyof Row; dir: 1 | -1 } | null>(null)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<Data>(`/api/app/reports/dsr-report/?${query}`).then((r) => { if (id === latest.current) { setD(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load.') }).finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])
  const pager = usePager(d?.rows.length ?? 0, 25)
  const { setPage } = pager
  useEffect(() => setPage(1), [query, setPage])
  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(sp)
    Object.entries(changes).forEach(([k, v]) => (v && v !== ALL ? next.set(k, v) : next.delete(k)))
    setSp(next, { replace: true })
  }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])
  const rows = useMemo(() => {
    const r = [...(d?.rows ?? [])]
    if (sort) r.sort((a, b) => sort.dir * ((Number(a[sort.key]) || 0) - (Number(b[sort.key]) || 0)))
    return r
  }, [d, sort])
  const exportUrl = `/reports/dsr-report/export/?${new URLSearchParams({ month: d?.month.value ?? '', department: sp.get('department') ?? '', dsr_type: sp.get('dsr_type') ?? 'all', show: sp.get('show') ?? 'all', q: sp.get('q') ?? '' })}`
  const sel = (id: string, label: string, value: string, key: string, opts: string[][]) => (
    <div className="grid gap-1.5"><label htmlFor={id} className="text-[13px] font-medium">{label}</label>
      <Select value={value} onValueChange={(v) => set({ [key]: v })}><SelectTrigger id={id} className="w-44"><SelectValue /></SelectTrigger>
        <SelectContent>{opts.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
  )
  const weekday = (day: number) => d ? 'SMTWTFS'[new Date(Number(d.month.value.slice(0, 4)), Number(d.month.value.slice(5)) - 1, day).getDay()] : ''
  const shown = rows.slice(pager.start, pager.end)
  const head = (key: keyof Row, label: string, right = true) => (
    <TableHead className={right ? 'text-right' : ''}>
      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => { pager.setPage(1); setSort(sort?.key === key && sort.dir === -1 ? { key, dir: 1 } : { key, dir: -1 }) }}>
        {label}{sort?.key === key && <span aria-hidden>{sort.dir === 1 ? '▲' : '▼'}</span>}
      </button>
    </TableHead>
  )
  /** A count that opens the drawer on the rows behind it (none when it is zero). */
  const count = (r: Row, n: number, focus: string, tone: string) => n > 0
    ? <button type="button" title="Click to see these" className={cn('rounded px-1.5 py-0.5 font-semibold tabular-nums underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring', tone)}
        onClick={(e) => { e.stopPropagation(); setOpen({ key: `emp:${r.id}`, focus }) }} onKeyDown={(e) => e.stopPropagation()}>{n}</button>
    : <span className="px-1.5 text-muted-foreground tabular-nums">0</span>
  const CELL: Record<string, string> = { submitted: 'bg-success/15 font-semibold text-success', missed: 'bg-destructive/10 font-semibold text-destructive', weekly_off: 'bg-muted/70 text-muted-foreground', holiday: 'bg-muted/70 text-muted-foreground', leave: 'bg-info/10 text-info', future: '' }
  const CELL_TEXT: Record<string, string> = { missed: '✕', weekly_off: 'WO', holiday: 'H', leave: 'L' }
  return (
    <>
      {d && <PrintHead title="DSR Report" info={{ ...d.print, landscape: true }} />}
      <PageHeader className="print:hidden" title="DSR Report" description="Who filed how many DSRs, who missed days, and what is waiting for approval."
        actions={<><Button variant="outline" size="sm" asChild><Link to="/reports">All reports</Link></Button><Button variant="outline" size="sm" onClick={() => window.print()}><PrinterIcon /> Print</Button><Button size="sm" asChild><a href={exportUrl} download><DownloadIcon /> Export to Excel</a></Button></>} />
      <div className="@container"><div className="flex gap-5">
        <ReportRail href="/app/reports/dsr-report" />
        <div className="min-w-0 flex-1">
          {d && <KpiStrip items={d.kpis} />}
          <Card className="mb-4 flex flex-wrap items-end gap-3 p-4 print:hidden">
            <div className="grid gap-1.5"><span className="text-[13px] font-medium">Month</span>
              <div className="flex items-center gap-1">
                <Button size="xs" variant="outline" aria-label="Previous month" onClick={() => d && set({ month: d.month.prev })}><ChevronLeftIcon /></Button>
                <Input type="month" className="w-44" aria-label="Month" value={d?.month.value ?? ''} onChange={(e) => e.target.value && set({ month: e.target.value })} />
                <Button size="xs" variant="outline" aria-label="Next month" disabled={!d?.month.next} onClick={() => d?.month.next && set({ month: d.month.next })}><ChevronRightIcon /></Button>
                {d && !d.month.is_current && <Button size="xs" variant="ghost" onClick={() => set({ month: '' })}>This month</Button>}
              </div></div>
            <div className="grid min-w-52 flex-1 gap-1.5"><label htmlFor="dr-q" className="text-[13px] font-medium">Search</label><Input id="dr-q" leftIcon={<SearchIcon />} placeholder="Name or employee ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            <div className="grid gap-1.5"><label htmlFor="dr-dept" className="text-[13px] font-medium">Department</label>
              <Select value={sp.get('department') || ALL} onValueChange={(v) => set({ department: v })}><SelectTrigger id="dr-dept" className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value={ALL}>All departments</SelectItem>{d?.departments.map((x) => <SelectItem key={x.id} value={String(x.id)}>{x.name}</SelectItem>)}</SelectContent></Select></div>
            {sel('dr-type', 'DSR type', sp.get('dsr_type') || 'all', 'dsr_type', TYPES)}
            {sel('dr-show', 'Show', sp.get('show') || 'all', 'show', SHOW)}
            <Segmented value={view} onValueChange={setView} options={[{ value: 'summary', label: 'Summary' }, { value: 'days', label: 'Day by day' }]} />
          </Card>
          {error && <Alert variant="danger" title={error} className="mb-3" />}
          <Card className="rp-card overflow-hidden p-0">
            {loading && !d ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
              : !d ? null : d.rows.length === 0 ? <div className="p-6"><EmptyState title="No employees match these filters." /></div> : (
                <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
                  <div className="overflow-x-auto">
                    {view === 'summary' ? (
                      <Table className="rp-table [&_td]:whitespace-nowrap [&_td]:px-2 [&_td]:py-2 [&_th]:px-2">
                        <TableHeader><TableRow>
                          <TableHead>Employee</TableHead><TableHead>Department</TableHead>
                          {head('dsrs', 'DSRs')}{head('days_submitted', 'Days filed')}{head('days_missed', 'Days missed')}{head('rate', 'Filing rate')}{head('hours', 'Hours')}
                          <TableHead className="text-right">Indoor / Outdoor</TableHead>{head('pending', 'Pending')}{head('rejected', 'Rejected')}<TableHead className="text-right">Last filed</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>{shown.map((r) => (
                          <TableRow key={r.id} className="cursor-pointer" tabIndex={0} title="Click for the month" onClick={() => setOpen({ key: `emp:${r.id}`, focus: '' })} onKeyDown={(e) => { if (e.key === 'Enter') setOpen({ key: `emp:${r.id}`, focus: '' }) }}>
                            <TableCell><div className="font-medium">{r.name}</div>{r.emp_id && <div className="text-xs text-muted-foreground">{r.emp_id}</div>}</TableCell>
                            <TableCell>{r.department || '—'}</TableCell>
                            <TableCell className="text-right">{r.dsrs ? count(r, r.dsrs, 'filed', 'text-primary') : <Badge variant="danger">None</Badge>}</TableCell>
                            <TableCell className="text-right tabular-nums">{r.days_submitted}</TableCell>
                            <TableCell className="text-right">{count(r, r.days_missed, 'missed', 'text-destructive')}</TableCell>
                            <TableCell className={cn('text-right tabular-nums', r.rate === null ? 'text-muted-foreground' : r.rate >= 90 ? 'text-success' : r.rate >= 60 ? 'text-warning' : 'text-destructive')}>{r.rate === null ? '—' : `${r.rate}%`}</TableCell>
                            <TableCell className="text-right tabular-nums">{r.hours || <span className="text-muted-foreground">0</span>}</TableCell>
                            <TableCell className="text-right tabular-nums text-muted-foreground">{r.indoor} / {r.outdoor}</TableCell>
                            <TableCell className="text-right">{count(r, r.pending, 'pending', 'text-warning')}</TableCell>
                            <TableCell className="text-right">{count(r, r.rejected, 'rejected', 'text-destructive')}</TableCell>
                            <TableCell className="text-right text-muted-foreground tabular-nums">{r.last ? new Date(r.last).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'}</TableCell>
                          </TableRow>
                        ))}</TableBody>
                        <TableFooter><TableRow>
                          <TableCell colSpan={2}>Total · {d.rows.length} {d.rows.length === 1 ? 'person' : 'people'}</TableCell>
                          <TableCell className="text-right tabular-nums">{d.totals.dsrs}</TableCell><TableCell className="text-right tabular-nums">{d.totals.days_submitted}</TableCell>
                          <TableCell className="text-right tabular-nums">{d.totals.days_missed}</TableCell><TableCell className="text-right tabular-nums">{d.totals.rate === null ? '—' : `${d.totals.rate}%`}</TableCell>
                          <TableCell className="text-right tabular-nums">{d.totals.hours}</TableCell><TableCell />
                          <TableCell className="text-right tabular-nums">{d.totals.pending}</TableCell><TableCell className="text-right tabular-nums">{d.totals.rejected}</TableCell><TableCell />
                        </TableRow></TableFooter>
                      </Table>
                    ) : (
                      <table className="rp-table w-max min-w-full border-collapse text-[11px]">
                        <thead><tr className="border-b">
                          <th className="sticky left-0 z-10 w-52 min-w-52 bg-card px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Employee</th>
                          {shown[0]?.cells.map(([day]) => <th key={day} className="w-8 min-w-8 px-0.5 py-1 text-center font-medium"><div className="tabular-nums">{day}</div><div className="text-[10px] font-normal text-muted-foreground">{weekday(day)}</div></th>)}
                        </tr></thead>
                        <tbody>{shown.map((r) => (
                          <tr key={r.id} className="cursor-pointer border-b border-border/60 hover:bg-muted/50" onClick={() => setOpen({ key: `emp:${r.id}`, focus: '' })}>
                            <td className="sticky left-0 z-[1] w-52 min-w-52 bg-card px-3 py-1.5"><div className="truncate text-[13px] font-medium">{r.name}</div><div className="truncate text-muted-foreground">{r.emp_id} · <b className="font-semibold text-foreground">{r.dsrs}</b> DSRs{r.days_missed > 0 && <> · <b className="font-semibold text-destructive">{r.days_missed}</b> missed</>}</div></td>
                            {r.cells.map(([day, kind, n]) => <td key={day} title={kind.replace('_', ' ')} className={cn('px-0.5 py-1.5 text-center tabular-nums', CELL[kind])}>{kind === 'submitted' ? n : CELL_TEXT[kind] ?? ''}</td>)}
                          </tr>
                        ))}</tbody>
                      </table>
                    )}
                  </div>
                  {view === 'days' && <p className="border-t px-4 py-2 text-xs text-muted-foreground"><b className="text-success">3</b> DSRs filed that day · <b className="text-destructive">✕</b> missed · WO weekly off · H holiday · L on leave</p>}
                </div>
              )}
            {pager.bar}
          </Card>
          {d && <p className="mt-2 text-xs text-muted-foreground print:hidden">{d.month.label}. Filing rate = working days with a DSR out of the past working days a DSR was due (weekly offs, holidays and full-day leave do not count). Click a person for their month, or a coloured number for just those days.</p>}
        </div>
      </div></div>
      {open && <DetailSheet key={`${open.key}-${open.focus}`} slug="dsr-report" params={query} rkey={open.key} focus={open.focus} onClose={() => setOpen(null)} />}
    </>
  )
}
