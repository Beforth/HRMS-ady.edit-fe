import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, PrinterIcon, SearchIcon } from '@/components/ui/icons'
import { PrintHead, usePager, type PrintInfo } from '@/components/shared'
import { api } from '@/lib/api'
import { fmtClock } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DetailSheet } from './ReportPage'
import { ReportRail } from './ReportRail'

type Day = [code: string, in_: string, out: string, hours: string]
interface Person {
  id: number; name: string; emp_id: string; department: string
  totals: { working: number; present: number; late: number; half: number; leave: number; absent: number; unmarked: number; pct: number; worked: string }
  cells: Day[]
}
interface Reg {
  period: { label: string; value: string; prev: string; next: string | null; is_current: boolean }
  departments: { id: number; name: string }[]
  days: { d: number; w: string; code: string; name: string }[]
  people: Person[]; print: PrintInfo
}
const ALL = '__all__'

/** What a day with no punches shows, instead of a time. */
const MARK: Record<string, { text: string; cls: string; tip: string }> = {
  A: { text: 'Abs', cls: 'text-destructive font-semibold', tip: 'Marked absent' },
  NM: { text: '—', cls: 'text-destructive/70', tip: 'Working day, not marked' },
  LV: { text: 'Lv', cls: 'text-info font-semibold', tip: 'On approved leave' },
  WO: { text: 'Off', cls: 'text-muted-foreground', tip: 'Weekly off' },
  H: { text: 'Hol', cls: 'text-muted-foreground', tip: 'Holiday' },
}
const CELL_BG: Record<string, string> = { A: 'bg-destructive/[0.06]', LV: 'bg-info/[0.07]', WO: 'bg-muted/70', H: 'bg-muted/70', HD: 'bg-warning/[0.08]' }
const link = 'rounded px-1 font-medium tabular-nums outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'

export default function AttendanceRegister() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<Reg | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [open, setOpen] = useState<{ id: number; focus: string } | null>(null)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<Reg>(`/api/app/reports/attendance-register/?${query}`)
      .then((r) => { if (id === latest.current) { setD(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load the register.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])
  const set = (changes: Record<string, string>) => { const n = new URLSearchParams(sp); Object.entries(changes).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setSp(n, { replace: true }) }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])
  const pager = usePager(d?.people.length ?? 0, 25)
  const shown = d?.people.slice(pager.start, pager.end) ?? []
  const month = d?.period.value ?? ''
  const detailParams = new URLSearchParams({ ...(month && { month }), ...(sp.get('department') && { department: sp.get('department')! }) }).toString()
  const exportUrl = `/reports/attendance-monthly/export/?${query}`

  return (
    <>
      {d && <PrintHead title="Monthly attendance register" info={d.print} />}
      <PageHeader className="print:hidden" title="Monthly attendance register" description="Check in, check out and hours for every date, one block per person."
        actions={<><Button variant="outline" asChild><Link to="/reports">All reports</Link></Button>
          {d && <Button variant="outline" onClick={() => window.print()}><PrinterIcon /> Print</Button>}
          {d && <Button variant="outline" asChild><a href={exportUrl}><DownloadIcon /> Excel</a></Button>}</>} />
      <div className="@container"><div className="flex gap-5">
        <ReportRail href="/reports/attendance-register" />
        <div className="min-w-0 flex-1">
          {d && (
            <div className="mb-3 flex flex-wrap items-center gap-3 print:hidden">
              <div className="flex items-center gap-1">
                <Button size="xs" variant="outline" aria-label="Previous month" onClick={() => set({ month: d.period.prev })}><ChevronLeftIcon /></Button>
                <Input type="month" className="w-44" aria-label="Month" value={d.period.value} onChange={(e) => e.target.value && set({ month: e.target.value })} />
                <Button size="xs" variant="outline" aria-label="Next month" disabled={!d.period.next} onClick={() => set({ month: d.period.next ?? '' })}><ChevronRightIcon /></Button>
                {!d.period.is_current && <Button size="xs" variant="ghost" onClick={() => set({ month: '' })}>This month</Button>}
              </div>
              <Select value={sp.get('department') || ALL} onValueChange={(v) => set({ department: v === ALL ? '' : v })}>
                <SelectTrigger className="w-52" aria-label="Department"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value={ALL}>All departments</SelectItem>{d.departments.map((x) => <SelectItem key={x.id} value={String(x.id)}>{x.name}</SelectItem>)}</SelectContent>
              </Select>
              <div className="relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input className="pl-8" placeholder="Name or employee ID" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              <span className="ml-auto text-sm text-muted-foreground">{d.period.label} · {d.people.length} {d.people.length === 1 ? 'person' : 'people'}</span>
            </div>
          )}
          {d && (
            <p className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {Object.values(MARK).map((m) => <span key={m.tip}><span className={cn('mr-1', m.cls)}>{m.text}</span>{m.tip}</span>)}
              <span><span className="mr-1 font-medium text-warning">9:42 AM</span>late or half day</span>
            </p>
          )}
          {error && <Alert variant="danger" title={error} className="mb-3" />}
          <Card className="rp-card overflow-hidden p-0">
            {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
              : !d ? null : d.people.length === 0 ? <div className="p-6"><EmptyState title="Nobody matches these filters." /></div> : (
                <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
                  <div className="overflow-x-auto">
                    <table className="rp-table w-max min-w-full border-collapse text-[11px]">
                      <thead>
                        <tr className="border-b bg-card">
                          <th className="sticky left-0 z-10 w-56 min-w-56 bg-card px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Employee</th>
                          <th className="sticky left-56 z-10 w-[4.75rem] min-w-[4.75rem] border-r bg-card px-2 text-left" />
                          {d.days.map((x) => (
                            <th key={x.d} title={x.name || undefined} className={cn('w-11 min-w-11 px-0.5 py-1 text-center font-medium', x.code ? 'bg-muted/70 text-muted-foreground' : 'text-foreground')}>
                              <div className="tabular-nums">{x.d}</div><div className="text-[10px] font-normal text-muted-foreground">{x.w}</div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      {shown.map((p) => (
                        <tbody key={p.id} className="break-inside-avoid border-b-2 border-border">
                          {(['Check in', 'Check out', 'Hours'] as const).map((label, row) => (
                            <tr key={label} className={row < 2 ? 'border-b border-border/50' : ''}>
                              {row === 0 && (
                                <td rowSpan={3} className="sticky left-0 z-[1] w-56 min-w-56 bg-card px-3 py-2 align-top">
                                  <button type="button" className="block max-w-full truncate text-left text-[13px] font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setOpen({ id: p.id, focus: '' })}>{p.name}</button>
                                  <div className="truncate text-muted-foreground">{p.emp_id || 'No ID'}{p.department && ` · ${p.department}`}</div>
                                  <div className="mt-1.5 text-[13px] font-semibold tabular-nums">{p.totals.worked || '0:00'} h <span className="text-xs font-normal text-muted-foreground">· {p.totals.pct}% of {p.totals.working} days</span></div>
                                  <div className="mt-0.5 flex flex-wrap gap-x-1 gap-y-0.5">
                                    {([['Present', p.totals.present, 'present', 'text-success'], ['Late', p.totals.late, 'late', 'text-warning'], ['Leave', p.totals.leave, 'leave', 'text-info'],
                                      ['Absent', p.totals.absent, 'absent', 'text-destructive'], ['Not marked', p.totals.unmarked, 'unmarked', 'text-destructive/80']] as const).filter(([, n]) => n > 0).map(([l, n, f, c]) =>
                                      <button key={l} type="button" className={cn(link, c)} onClick={() => setOpen({ id: p.id, focus: f })} title="Click to see these days">{l} {n}</button>)}
                                  </div>
                                </td>
                              )}
                              <td className="sticky left-56 z-[1] w-[4.75rem] min-w-[4.75rem] whitespace-nowrap border-r bg-card px-2 py-1 text-muted-foreground">{label}</td>
                              {p.cells.map(([code, tin, tout, hrs], i) => {
                                const m = MARK[code], punched = tin || tout
                                const text = row === 0 ? (punched || !m ? fmtClock(tin) : m.text) : row === 1 ? fmtClock(tout) : hrs
                                const warn = row === 0 && (code === 'L' || code === 'HD')
                                return (
                                  <td key={i} title={row === 0 && m ? m.tip : undefined}
                                    className={cn('px-0.5 py-1 text-center tabular-nums', CELL_BG[code] ?? (d.days[i].code ? 'bg-muted/70' : ''), row === 0 && !punched && m && m.cls, warn && 'font-medium text-warning', row === 2 && 'text-muted-foreground')}>{text}</td>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      ))}
                    </table>
                  </div>
                  {pager.bar}
                </div>
              )}
          </Card>
          {d && d.people.length > 0 && <p className="mt-2 text-xs text-muted-foreground print:hidden">Click a name to see their month, or a coloured number to see just those days.</p>}
        </div>
      </div></div>
      {open && <DetailSheet key={`${open.id}-${open.focus}`} slug="attendance-monthly" params={detailParams} rkey={`emp:${open.id}`} focus={open.focus} onClose={() => setOpen(null)} />}
    </>
  )
}
