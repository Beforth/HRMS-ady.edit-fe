import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon, UsersIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'
import type { Tracker, TrackerCell, TrackerLog } from './types'
import { OutcomeBadge } from '@/components/shared'

const ALL = '__all__'
const weekday = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' })
const dayNum = (iso: string) => String(Number(iso.slice(8)))
const OFF: Record<string, string> = { holiday: 'Holiday', weekly_off: 'Off', leave: 'Leave' }

function Cell({ c, compact }: { c: TrackerCell; compact: boolean }) {
  const tip = c.state === 'submitted'
    ? `${c.count} DSR${c.count === 1 ? '' : 's'}${c.hours != null ? ` · ${c.hours} h` : ''}${c.worked_off_day ? ` · worked on ${c.worked_off_day}` : ''}`
    : c.state === 'missed' ? 'No DSR submitted' : c.state === 'future' ? '' : c.off_name || OFF[c.state]
  let body: React.ReactNode
  if (c.state === 'submitted') body = <span className="inline-flex items-center gap-1 font-medium text-success"><CheckIcon className="size-3.5" />{!compact && c.count}</span>
  else if (c.state === 'missed') body = <span className="inline-block size-2 rounded-full bg-destructive" aria-label="Missed" />
  else if (c.state === 'future') body = <span className="text-muted-foreground">·</span>
  else body = <span className="text-[11px] text-muted-foreground">{compact ? OFF[c.state][0] : OFF[c.state]}</span>
  return <TableCell title={tip} className={`px-1 text-center ${c.state === 'missed' ? 'bg-destructive/5' : ''} ${c.state === 'submitted' ? 'bg-success/5' : ''}`}>{body}</TableCell>
}

function LogDialog({ employeeId, from, to, onClose }: { employeeId: number; from: string; to: string; onClose: () => void }) {
  const [kind, setKind] = useState<'indoor' | 'outdoor'>('indoor')
  const [d, setD] = useState<TrackerLog | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    setError('')
    api<TrackerLog>(`/api/app/dsr/tracker/log/?employee_id=${employeeId}&dsr_type=${kind}&from=${from}&to=${to}`)
      .then(setD).catch((e) => setError(e instanceof Error ? e.message : 'Could not load the DSR log.'))
  }, [employeeId, kind, from, to])

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{d ? `${d.employee.name} · DSR log` : 'DSR log'}</DialogTitle>
          <DialogDescription>{fmtDate(from)} to {fmtDate(to)}{d?.employee.department ? ` · ${d.employee.department}` : ''}</DialogDescription>
        </DialogHeader>
        {error && <Alert variant="danger" title={error} />}
        {d && (
          <Segmented value={kind} onValueChange={(v) => setKind(v as 'indoor' | 'outdoor')}
            options={[{ value: 'indoor', label: <>Indoor <span className="text-muted-foreground">{d.counts.indoor}</span></> }, { value: 'outdoor', label: <>Outdoor <span className="text-muted-foreground">{d.counts.outdoor}</span></> }]} />
        )}
        {!d && !error && <Skeleton className="h-32 w-full" />}
        {d && (d.rows.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No DSRs in this period.</p> : (
          <Table>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Task</TableHead><TableHead>Hours</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {d.rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap font-medium">{fmtDate(r.date)}</TableCell>
                  <TableCell>{r.task}</TableCell>
                  <TableCell className="whitespace-nowrap">{r.hours_text}</TableCell>
                  <TableCell><OutcomeBadge value={r.status.value} variant={r.status.value === 'approved' ? 'success' : r.status.value === 'rejected' ? 'danger' : 'warning'} label={r.status.label} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}
        {d?.truncated && <p className="text-xs text-muted-foreground">Showing the latest {d.max_rows} of {d.counts[kind]}.</p>}
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function DsrTracker() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<Tracker | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [open, setOpen] = useState<number | null>(null)
  const latest = useRef(0)

  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<Tracker>(`/api/app/dsr/tracker/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load the tracker.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])

  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(sp)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setSp(next, { replace: true })
  }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const mode = data?.view_mode ?? ((sp.get('view') as string) || 'daily')
  const inRange = mode === 'range'
  const compact = (data?.days.length ?? 0) > 10
  const title = data && (data.start === data.end ? fmtDate(data.start) : `${fmtDate(data.start)} – ${fmtDate(data.end)}`)
  const go = (anchor: string | null) => anchor && set({ date: anchor, from: '', to: '' })

  return (
    <>
      <PageHeader title="DSR Submission Tracker" description="Who has submitted a DSR, day by day. Weekly offs, holidays and approved leave are not counted as missed." />

      <Card className="mb-4 grid gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented value={inRange ? '' : mode} onValueChange={(v) => set({ view: v, from: '', to: '' })}
            options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />
          {!inRange && (
            <div className="flex items-center gap-1">
              <Button size="sm" variant="outline" aria-label="Previous" disabled={!data?.prev_anchor} onClick={() => go(data?.prev_anchor ?? null)}><ChevronLeftIcon /></Button>
              <Input type="date" aria-label="Date" className="w-40" value={sp.get('date') ?? data?.anchor ?? ''} onChange={(e) => set({ date: e.target.value })} />
              <Button size="sm" variant="outline" aria-label="Next" disabled={!data?.next_anchor} onClick={() => go(data?.next_anchor ?? null)}><ChevronRightIcon /></Button>
              <Button size="sm" variant="ghost" onClick={() => set({ date: '' })}>Today</Button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="text-muted-foreground">or range</span>
            <Input type="date" aria-label="From" className="w-40" value={sp.get('from') ?? ''} onChange={(e) => set({ from: e.target.value })} />
            <span className="text-muted-foreground">to</span>
            <Input type="date" aria-label="To" className="w-40" value={sp.get('to') ?? ''} onChange={(e) => set({ to: e.target.value })} />
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <span className="text-[13px] font-medium">Department</span>
            <Select value={sp.get('department') || ALL} onValueChange={(v) => set({ department: v === ALL ? '' : v })}>
              <SelectTrigger aria-label="Department" className="w-52"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All departments</SelectItem>
                {(data?.departments ?? []).map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid min-w-56 flex-1 gap-1.5">
            <label htmlFor="trk-q" className="text-[13px] font-medium">Search</label>
            <Input id="trk-q" leftIcon={<SearchIcon />} placeholder="Name or employee ID…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <label className="flex h-(--control-h) items-center gap-2 text-sm"><Checkbox checked={sp.get('only_missing') === '1'} onCheckedChange={(c) => set({ only_missing: c ? '1' : '' })} /> Only people who missed a day</label>
        </div>
      </Card>

      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {data?.range_clamped && <Alert variant="warning" title={`Showing the first ${data.max_range_days} days of that range.`} className="mb-3" />}

      {data && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="mr-2 font-semibold">{title}</span>
          <Badge><UsersIcon className="size-3.5" /> {data.total_employees} people</Badge>
          <Badge variant="success">{data.submitted_people} submitted</Badge>
          <Badge variant="danger">{data.not_submitted_people} not submitted</Badge>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        {loading && !data ? (
          <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : data && data.rows.length === 0 ? (
          <div className="p-6"><EmptyState icon={<UsersIcon />} title="No employees match." /></div>
        ) : data ? (
          <div className={`overflow-x-auto ${loading ? 'opacity-60' : ''} transition-opacity`}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 z-10 min-w-48 bg-card">Employee</TableHead>
                  {data.days.map((d) => (
                    <TableHead key={d} className="px-1 text-center" title={fmtDate(d)}>
                      <div className="text-[10px] font-normal">{weekday(d)}</div><div>{dayNum(d)}</div>
                    </TableHead>
                  ))}
                  <TableHead className="text-center">Days</TableHead>
                  <TableHead className="text-center">DSRs</TableHead>
                  <TableHead className="text-center">Missed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.employee.id}>
                    <TableCell className="sticky left-0 z-10 bg-card">
                      <button type="button" className="text-left" onClick={() => setOpen(r.employee.id)} title="Open DSR log">
                        <div className="font-medium hover:text-primary hover:underline">{r.employee.name}</div>
                        <div className="text-xs text-muted-foreground">{[r.employee.emp_id, r.employee.department].filter(Boolean).join(' · ')}</div>
                      </button>
                    </TableCell>
                    {r.cells.map((c) => <Cell key={c.date} c={c} compact={compact} />)}
                    <TableCell className="text-center tabular-nums">{r.days_submitted}</TableCell>
                    <TableCell className="text-center tabular-nums">{r.total_reports}</TableCell>
                    <TableCell className={`text-center tabular-nums ${r.days_missed ? 'font-semibold text-destructive' : ''}`}>{r.days_missed}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}
      </Card>
      {open !== null && data && <LogDialog employeeId={open} from={data.start} to={data.end} onClose={() => setOpen(null)} />}
    </>
  )
}
