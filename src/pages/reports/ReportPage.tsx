import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/ui/empty-state'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, PrinterIcon, SearchIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { ReportVisuals } from './ReportVisuals'
import { KpiStrip, PrintHead, usePager, type Kpi, type PrintInfo } from '@/components/shared'
import { ReportRail } from './ReportRail'

type Cell = string | number | null
interface Col { label: string; kind: 'text' | 'num' | 'money' | 'status'; focus?: string }
interface Stat { label: string; value: string | number; tone?: Kpi['tone']; focus?: string }
interface Section { title: string; note: string; stats?: Stat[] | null; columns: Col[]; rows: Cell[][]; totals: Cell[] | null }
interface Page {
  report: { slug: string; title: string; desc: string; group: string; filters: string[] }
  kpis: Kpi[]; columns: Col[]; rows: { cells: Cell[]; key: string | null }[]; totals: Cell[] | null; note: string; noun: string; row_count: number
  sort: { col: number; dir: 'asc' | 'desc' } | null; has_detail: boolean
  period: { kind: 'month' | 'date' | 'none'; label: string; value?: string; prev: string | null; next: string | null; is_current: boolean }
  print: PrintInfo; filters: { department: string; q: string }; departments: { id: number; name: string }[]; export_url: string
}
interface Drawer { name: string; sub: string; status: string; profile: { label: string; value: string }[]; sections: Section[]; employee_id: number | null }
const ALL = '__all__'
const GOOD = ['Present', 'On leave', 'Active', 'Approved', 'Completed'], WARN = ['Late', 'Half day', 'On notice', 'Pending approval'], BAD = ['Absent', 'Left', 'Not marked', 'Missed', 'Rejected']
/** The colour of a clickable count, by what it counts. Whole class names for Tailwind. */
const FOCUS_TONE: Record<string, string> = {
  present: 'text-success hover:bg-success/10', late: 'text-warning hover:bg-warning/15', half: 'text-warning hover:bg-warning/15', early: 'text-warning hover:bg-warning/15',
  leave: 'text-info hover:bg-info/10', absent: 'text-destructive hover:bg-destructive/10', unmarked: 'text-destructive hover:bg-destructive/10', overtime: 'text-primary hover:bg-primary/10',
}
const STAT_TEXT: Record<string, string> = { primary: 'text-primary', success: 'text-success', warning: 'text-warning', danger: 'text-destructive', info: 'text-info', neutral: 'text-foreground' }
const isNum = (k: Col['kind']) => k === 'num' || k === 'money'

const fmt = (v: Cell, kind: Col['kind']) => {
  if (v === null || v === '') return ''
  if (kind === 'money') return Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  if (kind === 'num') return Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })
  return String(v)
}
function CellView({ v, kind }: { v: Cell; kind: Col['kind'] }) {
  if (kind === 'status') {
    const s = String(v ?? '')
    return <Badge variant={GOOD.includes(s) ? 'success' : WARN.includes(s) ? 'warning' : BAD.includes(s) ? 'danger' : 'default'}>{s}</Badge>
  }
  return <>{fmt(v, kind)}</>
}

/** `paged`: show one page at a time (sorting and the totals still cover every row; printing always prints every row). */
function Grid({ columns, rows, totals, onRow, onCount, rowKeys, sort, paged, dense }: { paged?: boolean; dense?: boolean; onCount?: (i: number, focus: string) => void; columns: Col[]; rows: Cell[][]; totals: Cell[] | null; onRow?: (i: number) => void; rowKeys?: (string | null)[]; sort?: { col: number; dir: 'asc' | 'desc' } | null }) {
  const [s, setS] = useState(sort ?? null)
  const order = useMemo(() => {
    const idx = rows.map((_, i) => i)
    if (!s) return idx
    const num = isNum(columns[s.col].kind), m = s.dir === 'asc' ? 1 : -1
    return idx.sort((a, b) => m * (num ? (Number(rows[a][s.col]) || 0) - (Number(rows[b][s.col]) || 0) : String(rows[a][s.col] ?? '').localeCompare(String(rows[b][s.col] ?? ''))))
  }, [rows, s, columns])
  const pager = usePager(order.length)
  const shown = paged ? order.slice(pager.start, pager.end) : order
  return (
    <div>
    <div className="overflow-x-auto">
      <Table className={dense ? 'rp-table [&_td]:whitespace-nowrap [&_td]:px-2 [&_td]:py-2 [&_th]:px-2' : 'rp-table'}>
        <TableHeader><TableRow>
          {columns.map((c, i) => (
            <TableHead key={i} className={isNum(c.kind) ? 'text-right' : ''}>
              <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => { pager.setPage(1); setS(s?.col === i && s.dir === 'asc' ? { col: i, dir: 'desc' } : { col: i, dir: 'asc' }) }}>
                {c.label}{s?.col === i && <span aria-hidden>{s.dir === 'asc' ? '▲' : '▼'}</span>}
              </button>
            </TableHead>
          ))}
        </TableRow></TableHeader>
        <TableBody>
          {shown.map((i) => {
            const clickable = !!onRow && !!rowKeys?.[i]
            return (
              <TableRow key={i} className={clickable ? 'cursor-pointer' : ''} tabIndex={clickable ? 0 : undefined} onClick={clickable ? () => onRow!(i) : undefined}
                onKeyDown={clickable ? (e) => { if (e.key === 'Enter') onRow!(i) } : undefined} title={clickable ? 'Click for details' : undefined}>
                {rows[i].map((v, j) => {
                  const fc = columns[j].focus
                  return (
                    <TableCell key={j} className={isNum(columns[j].kind) ? 'text-right tabular-nums' : ''}>
                      {fc && onCount && clickable && Number(v) > 0
                        ? <button type="button" title="Click to see these days" className={`rounded px-1.5 py-0.5 font-semibold outline-none underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring ${FOCUS_TONE[fc] ?? ''}`}
                            onClick={(e) => { e.stopPropagation(); onCount(i, fc) }} onKeyDown={(e) => e.stopPropagation()}>{fmt(v, columns[j].kind)}</button>
                        : <CellView v={v} kind={columns[j].kind} />}
                    </TableCell>
                  )
                })}
              </TableRow>
            )
          })}
          {totals && <TableRow className="bg-muted/40 font-semibold">{totals.map((v, j) => <TableCell key={j} className={isNum(columns[j].kind) ? 'text-right tabular-nums' : ''}>{fmt(v, columns[j].kind)}</TableCell>)}</TableRow>}
        </TableBody>
      </Table>
    </div>
    {paged && pager.bar}
    </div>
  )
}

export function DetailSheet({ slug, params, rkey, focus: first = '', onClose }: { slug: string; params: string; rkey: string; focus?: string; onClose: () => void }) {
  const [d, setD] = useState<Drawer | null>(null)
  const [error, setError] = useState('')
  const [focus, setFocus] = useState(first)       // which count is clicked: the table shows just those days
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const qs = new URLSearchParams(params); qs.set('key', rkey)
    if (focus) qs.set('focus', focus)
    setBusy(true)
    api<Drawer>(`/api/app/reports/${slug}/detail/?${qs}`).then((r) => { setD(r); setError('') }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')).finally(() => setBusy(false))
  }, [slug, params, rkey, focus])
  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="overflow-y-auto sm:max-w-2xl">
        <SheetHeader><SheetTitle>{d?.name ?? 'Details'}</SheetTitle><SheetDescription>{d ? d.sub : ' '}</SheetDescription></SheetHeader>
        {error && <Alert variant="danger" title={error} />}
        {!d && !error && <Skeleton className="h-48 w-full" />}
        {d && (
          <div className={`grid gap-5 transition-opacity ${busy ? 'opacity-60' : ''}`}>
            {d.status && <div><Badge variant={d.status === 'Active' ? 'success' : d.status === 'On notice' ? 'warning' : 'default'}>{d.status}</Badge></div>}
            {d.profile.length > 0 && <dl className="grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">{d.profile.map((p) => <div key={p.label} className="min-w-0"><dt className="text-xs text-muted-foreground">{p.label}</dt><dd className="truncate" title={p.value}>{p.value}</dd></div>)}</dl>}
            {d.employee_id && <div><Button size="sm" variant="outline" asChild><Link to={`/employees/${d.employee_id}/edit`}>Open employee</Link></Button></div>}
            {d.sections.map((s, i) => (
              <section key={i}>
                {s.stats && s.stats.length > 0 && (
                  <div className="mb-4 overflow-hidden rounded-lg border bg-card"><div className="-mb-px -ml-px grid grid-cols-3 sm:grid-cols-4">
                    {s.stats.map((t) => {
                      const on = !!t.focus && t.focus === focus
                      const inner = <><div className="truncate text-[11px] text-muted-foreground">{t.label}</div><div className={`mt-0.5 text-lg font-semibold leading-tight tabular-nums ${STAT_TEXT[t.tone ?? 'neutral']}`}>{t.value}</div></>
                      return t.focus
                        ? <button key={t.label} type="button" aria-pressed={on} title={on ? 'Show every day' : 'Show only these days'} onClick={() => setFocus(on ? '' : t.focus!)}
                            className={`border-b border-l px-3 py-2 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring ${on ? 'bg-secondary ring-2 ring-inset ring-primary' : ''}`}>{inner}</button>
                        : <div key={t.label} className="border-b border-l px-3 py-2">{inner}</div>
                    })}
                  </div></div>
                )}
                {s.title && <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">{s.title}{focus && <button type="button" className="text-xs font-normal text-primary hover:underline" onClick={() => setFocus('')}>Show every day</button>}</h3>}
                {s.note && <p className="mb-1 text-xs text-muted-foreground">{s.note}</p>}
                {s.rows.length === 0 ? <p className="text-sm text-muted-foreground">Nothing to show.</p> : <Grid dense columns={s.columns} rows={s.rows} totals={s.totals} />}
              </section>
            ))}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

export default function ReportPage() {
  const { slug } = useParams()
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<Page | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [open, setOpen] = useState<{ key: string; focus: string } | null>(null)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<Page>(`/api/app/reports/${slug}/?${query}`)
      .then((r) => { if (id === latest.current) { setD(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load the report.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [slug, query])
  useEffect(load, [load])
  const set = (changes: Record<string, string>) => { const n = new URLSearchParams(sp); Object.entries(changes).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setSp(n, { replace: true }) }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])
  const f = d?.report.filters ?? []
  const pk = d?.period.kind === 'month' ? 'month' : 'date'
  const rows = useMemo(() => (d?.rows ?? []).map((r) => r.cells), [d])
  return (
    <>
      {d && <PrintHead title={d.report.title} info={d.print} />}
      <PageHeader className="print:hidden" title={d?.report.title ?? 'Report'} description={d?.report.desc}
        actions={<><Button variant="outline" asChild><Link to="/reports">All reports</Link></Button>
          {d && <Button variant="outline" onClick={() => window.print()}><PrinterIcon /> Print</Button>}
          {d && <Button variant="outline" asChild><a href={d.export_url}><DownloadIcon /> Excel</a></Button>}</>} />
      <div className="@container"><div className="flex gap-5">
      <ReportRail href={`/app/reports/${slug}`} />
      <div className="min-w-0 flex-1">
      {d && (
        <div className="mb-3 flex flex-wrap items-center gap-3 print:hidden">
          {d.period.kind !== 'none' && (
            <div className="flex items-center gap-1">
              <Button size="xs" variant="outline" aria-label="Previous" onClick={() => set({ [pk]: d.period.prev ?? '' })}><ChevronLeftIcon /></Button>
              <Input type={pk === 'month' ? 'month' : 'date'} className="w-44" aria-label="Period" value={d.period.value ?? ''} onChange={(e) => e.target.value && set({ [pk]: e.target.value })} />
              <Button size="xs" variant="outline" aria-label="Next" disabled={!d.period.next} onClick={() => set({ [pk]: d.period.next ?? '' })}><ChevronRightIcon /></Button>
              {!d.period.is_current && <Button size="xs" variant="ghost" onClick={() => set({ [pk]: '' })}>Today</Button>}
            </div>
          )}
          {f.includes('department') && (
            <Select value={sp.get('department') || ALL} onValueChange={(v) => set({ department: v === ALL ? '' : v })}>
              <SelectTrigger className="w-52" aria-label="Department"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={ALL}>All departments</SelectItem>{d.departments.map((x) => <SelectItem key={x.id} value={String(x.id)}>{x.name}</SelectItem>)}</SelectContent>
            </Select>
          )}
          {f.includes('q') && <div className="relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Name or employee ID" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>}
          <span className="ml-auto text-sm text-muted-foreground">{d.period.label} · {d.row_count} {d.noun}</span>
        </div>
      )}
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {d?.note && d.kpis.length === 0 && <Alert variant="info" title={d.note} className="mb-3 print:hidden" />}
      {d && d.kpis.length > 0 && <KpiStrip items={d.kpis} />}
      {d && d.rows.length > 0 && d.kpis.length === 0 && <ReportVisuals columns={d.columns} rows={rows} totals={d.totals} noun={d.noun} sortCol={d.sort?.col} />}
      <Card className="rp-card overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : d.rows.length === 0 ? <div className="p-6"><EmptyState title="Nothing to show for these filters." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <Grid paged dense={d.kpis.length > 0} key={`${slug}-${query}`} columns={d.columns} rows={rows} totals={d.totals} sort={d.sort} rowKeys={d.rows.map((r) => r.key)}
                onRow={(i) => setOpen({ key: d.rows[i].key!, focus: '' })} onCount={(i, focus) => setOpen({ key: d.rows[i].key!, focus })} />
            </div>
          )}
      </Card>
      {d?.has_detail && <p className="mt-2 text-xs text-muted-foreground print:hidden">{d.kpis.length > 0 ? `${d.note} Click a person to see their month.` : 'Click a row to see the records behind it.'}</p>}
      </div></div></div>
      {open && slug && <DetailSheet key={`${open.key}-${open.focus}`} slug={slug} params={query} rkey={open.key} focus={open.focus} onClose={() => setOpen(null)} />}
    </>
  )
}
