import { AutoStat } from '@/components/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { CalendarDaysIcon, DownloadIcon, EyeIcon, SearchIcon, TrashIcon } from '@/components/ui/icons'
import AttendanceExport from './AttendanceExport'
import { useAuth } from '@/auth/AuthProvider'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface Row {
  id: number; employee: { id: number; name: string }; date: string
  check_in: string; check_in_place: string; check_out: string; check_out_place: string
  hours: number; hours_text: string; status: { label: string; tone: 'success' | 'warning' | 'danger' }; manual: boolean
  check_in_photo: string; check_out_photo: string; can_delete: boolean
}
interface Detail extends Row {
  check_in_lat: number | null; check_in_lng: number | null; check_out_lat: number | null; check_out_lng: number | null
  is_late: boolean; is_half_day: boolean; is_early_departure: boolean
  override_reason: string; override_by: string; created_at: string; updated_at: string
}
interface List {
  rows: Row[]
  page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
  stats: { total: number; present_today?: number; absent_today?: number; late_today?: number; total_hours?: number }
  filters?: { status: { value: string; label: string }[] }
}
const ALL = '__all__'
const time12 = (iso: string) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '')
const dash = <span className="text-muted-foreground">—</span>

function When({ iso, place }: { iso: string; place: string }) {
  if (!iso) return dash
  return <div><div>{time12(iso)}</div>{place && <div className="text-xs text-muted-foreground">{place}</div>}</div>
}

function DetailDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const [d, setD] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<Detail>(`/api/app/attendance/records/${id}/`).then(setD).catch((e) => setError(e.message)) }, [id])
  const line = (label: string, v?: React.ReactNode) => <div className="grid grid-cols-[9rem_1fr] gap-2 text-sm"><span className="text-muted-foreground">{label}</span><span>{v || '—'}</span></div>
  const coords = (lat: number | null, lng: number | null) => (lat != null && lng != null ? `${lat}, ${lng}` : '')
  const photo = (url: string, label: string) => url && <a href={url} target="_blank" rel="noreferrer" className="grid gap-1 text-xs text-muted-foreground"><img src={url} alt={label} className="h-32 w-32 rounded-lg border object-cover" />{label}</a>
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{d ? `${d.employee.name} · ${fmtDate(d.date)}` : 'Attendance record'}</DialogTitle><DialogDescription>{d ? `${d.status.label}${d.manual ? ' · marked by hand' : ''}` : ' '}</DialogDescription></DialogHeader>
        {error && <Alert variant="danger" title={error} />}
        {!d && !error && <Skeleton className="h-48 w-full" />}
        {d && (
          <div className="grid gap-1.5">
            {line('Check in', d.check_in ? `${time12(d.check_in)}${d.check_in_place ? ' · ' + d.check_in_place : ''}` : '')}
            {line('Check-in position', coords(d.check_in_lat, d.check_in_lng))}
            {line('Check out', d.check_out ? `${time12(d.check_out)}${d.check_out_place ? ' · ' + d.check_out_place : ''}` : '')}
            {line('Check-out position', coords(d.check_out_lat, d.check_out_lng))}
            {line('Working hours', d.hours_text)}
            {line('Late', d.is_late ? 'Yes' : 'No')}{line('Half day', d.is_half_day ? 'Yes' : 'No')}{line('Left early', d.is_early_departure ? 'Yes' : 'No')}
            {d.manual && line('Reason', d.override_reason)}{d.manual && line('Marked by', d.override_by)}
            {line('Created', d.created_at.replace('T', ' ').slice(0, 16))}{line('Updated', d.updated_at.replace('T', ' ').slice(0, 16))}
            {(d.check_in_photo || d.check_out_photo) && <div className="mt-2 flex gap-4">{photo(d.check_in_photo, 'Check-in photo')}{photo(d.check_out_photo, 'Check-out photo')}</div>}
          </div>
        )}
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DeleteDialog({ row, onClose }: { row: Row; onClose: (changed: boolean) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function go() {
    setBusy(true); setError('')
    try { await api(`/api/app/attendance/records/${row.id}/delete/`, { method: 'POST', body: {} }); toast.success('Attendance record deleted.'); onClose(true) } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Delete this record?</DialogTitle><DialogDescription>{row.employee.name}, {fmtDate(row.date)}. This cannot be undone.</DialogDescription></DialogHeader>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void go()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** `kind` = machine: biometric-machine records. web: records marked from the website. */
export default function AttendanceRecords({ kind }: { kind: 'machine' | 'web' }) {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const { can } = useAuth()
  const [exporting, setExporting] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [del, setDel] = useState<Row | null>(null)
  const latest = useRef(0)
  const query = sp.toString()
  const path = kind === 'machine' ? '/api/app/attendance/records/' : '/api/app/attendance/web-records/'

  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`${path}?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load records.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [path, query])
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

  const s = data?.stats
  const stat = (label: string, v?: number | string) => <AutoStat label={label} value={v ?? '—'} />

  return (
    <>
      <PageHeader title={kind === 'machine' ? 'Attendance Records' : 'Web Portal Records'}
        description={kind === 'machine' ? 'Records from the biometric machine.' : 'Check-ins and check-outs marked from the website, by location or by hand.'}
        actions={kind === 'machine' && can('attendance.view_all') ? <Button size="sm" variant="outline" onClick={() => setExporting(true)}><DownloadIcon /> Export</Button> : undefined} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kind === 'machine' ? <>{stat('Total records', s?.total)}{stat('Present today', s?.present_today)}{stat('Absent today', s?.absent_today)}{stat('Late today', s?.late_today)}</>
          : <>{stat('Total records', s?.total)}{stat('Total hours', s?.total_hours !== undefined ? s.total_hours.toFixed(2) : undefined)}</>}
      </div>
      <Card className="mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="grid min-w-60 flex-1 gap-1.5"><label htmlFor="att-q" className="text-[13px] font-medium">Search</label><Input id="att-q" leftIcon={<SearchIcon />} placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="grid gap-1.5"><label htmlFor="att-from" className="text-[13px] font-medium">From</label><Input id="att-from" type="date" value={sp.get('date_from') ?? ''} onChange={(e) => set({ date_from: e.target.value })} /></div>
        <div className="grid gap-1.5"><label htmlFor="att-to" className="text-[13px] font-medium">To</label><Input id="att-to" type="date" value={sp.get('date_to') ?? ''} onChange={(e) => set({ date_to: e.target.value })} /></div>
        {kind === 'machine' && (
          <div className="grid gap-1.5"><span className="text-[13px] font-medium">Status</span>
            <Select value={sp.get('status') || ALL} onValueChange={(v) => set({ status: v === ALL ? '' : v })}>
              <SelectTrigger aria-label="Status" className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={ALL}>All statuses</SelectItem>{(data?.filters?.status ?? []).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}
      </Card>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
          : !data ? null : data.rows.length === 0 ? <div className="p-6"><EmptyState icon={<CalendarDaysIcon />} title="No attendance records found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table stickyHead>
                  <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Date</TableHead><TableHead>Check in</TableHead><TableHead>Check out</TableHead><TableHead>Working hours</TableHead><TableHead>Status</TableHead><TableHead className="w-20" /></TableRow></TableHeader>
                  <TableBody>
                    {data.rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.employee.name}</TableCell>
                        <TableCell className="whitespace-nowrap">{fmtDate(r.date)}</TableCell>
                        <TableCell><When iso={r.check_in} place={r.check_in_place} /></TableCell>
                        <TableCell><When iso={r.check_out} place={r.check_out_place} /></TableCell>
                        <TableCell className="whitespace-nowrap">{(kind === 'machine' ? r.hours_text : r.hours ? `${r.hours} hrs` : '') || dash}</TableCell>
                        <TableCell className="whitespace-nowrap"><Badge variant={r.status.tone}>{r.status.label}</Badge>{r.manual && <Badge className="ml-1.5">Manual</Badge>}</TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <Button size="xs" variant="ghost" title="View" aria-label={`View ${r.employee.name} ${fmtDate(r.date)}`} onClick={() => setOpen(r.id)}><EyeIcon /></Button>
                          {r.can_delete && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${r.employee.name} ${fmtDate(r.date)}`} onClick={() => setDel(r)}><TrashIcon /></Button>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                  <span>Rows per page</span>
                  <Select value={String(data.page.per_page)} onValueChange={(v) => set({ per_page: v })}>
                    <SelectTrigger aria-label="Rows per page" className="h-8 w-20"><SelectValue /></SelectTrigger>
                    <SelectContent>{data.page.per_page_choices.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                  </Select>
                  <span>{data.page.total} total</span>
                </div>
                {data.page.num_pages > 1 && <Pagination page={data.page.number} pageCount={data.page.num_pages} onPageChange={(p) => set({ page: String(p) }, true)} />}
              </div>
            </div>
          )}
      </Card>
      {open !== null && <DetailDialog id={open} onClose={() => setOpen(null)} />}
      {del && <DeleteDialog row={del} onClose={(changed) => { setDel(null); if (changed) load() }} />}
      {exporting && <AttendanceExport filters={{ q: sp.get('q') ?? '', date_from: sp.get('date_from') ?? '', date_to: sp.get('date_to') ?? '', status: sp.get('status') ?? '' }} onClose={() => setExporting(false)} />}
    </>
  )
}
