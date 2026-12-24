import { Tooltip, TruncatedText } from '@/components/ui/tooltip'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InboxIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate, fmtDayTime } from '@/lib/format'
import type { ApproverDetail, ApproverOverview as Overview, ApproverRow } from './types'

const ALL = '__all__'
const STATUS = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' } as const
const TONE = { pending: 'bg-warning', approved: 'bg-success', rejected: 'bg-destructive' } as const

function Count({ n, onClick, tone }: { n: number; onClick: () => void; tone: string }) {
  if (!n) return <span className="text-muted-foreground/50">0</span>
  return <button type="button" onClick={onClick} className={`font-semibold underline-offset-2 hover:underline ${tone}`}>{n}</button>
}

function Chart({ rows }: { rows: ApproverRow[] }) {
  const top = rows.slice(0, 10)
  const max = Math.max(1, ...top.map((r) => r.total))
  if (!top.length) return null
  return (
    <Card className="mb-4 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Leave Status by Approver</h2>
        <span className="text-xs text-muted-foreground">
          {top.length === 1 ? "Showing the selected approver's leave status." : `Showing the top ${top.length} approvers by total leaves.`}
        </span>
      </div>
      <div className="mb-3 flex gap-4 text-xs text-muted-foreground">
        {(Object.keys(STATUS) as (keyof typeof STATUS)[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-sm ${TONE[k]}`} />{STATUS[k]}</span>
        ))}
      </div>
      <ul className="grid gap-2">
        {top.map((r) => (
          <li key={r.key} className="grid grid-cols-[10rem_1fr_2rem] items-center gap-3 text-sm">
            <TruncatedText>{r.name}</TruncatedText>
            <div className="flex h-5 overflow-hidden rounded bg-muted" style={{ width: `${(r.total / max) * 100}%` }}>
              {(Object.keys(STATUS) as (keyof typeof STATUS)[]).map((k) => r[k] > 0 && (
                <Tooltip key={k} content={`${STATUS[k]}: ${r[k]}`}><span className={TONE[k]} style={{ width: `${(r[k] / r.total) * 100}%` }} /></Tooltip>
              ))}
            </div>
            <span className="text-right font-medium">{r.total}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function DetailDialog({ approver, status, qs, onClose }: { approver: string; status: keyof typeof STATUS; qs: string; onClose: () => void }) {
  const [d, setD] = useState<ApproverDetail | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    api<ApproverDetail>(`/api/app/leave/approver-overview/detail/?status=${status}&approver=${encodeURIComponent(approver)}${qs}`)
      .then(setD).catch((e) => setErr(e instanceof Error ? e.message : 'Could not load these leaves.'))
  }, [approver, status, qs])
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{d?.title ?? `${STATUS[status]} leaves`}</DialogTitle>
          <DialogDescription>{d ? `${d.rows.length} leave(s)` : 'Loading…'}</DialogDescription>
        </DialogHeader>
        {err && <Alert variant="danger" title={err} />}
        {!d && !err && <Skeleton className="h-40 w-full" />}
        {d && d.rows.length === 0 && <EmptyState icon={<InboxIcon />} title={`No ${status} leaves found for the selected filters.`} />}
        {d && d.rows.length > 0 && (
          <div className="max-h-[60vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Employee</TableHead><TableHead>Leave</TableHead><TableHead>Detail</TableHead><TableHead>Level</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {d.rows.map((r, i) => (
                  <TableRow key={`${r.leave_id}-${i}`}>
                    <TableCell><div className="font-medium">{r.employee.name}</div><div className="text-xs text-muted-foreground">{r.employee.emp_id}</div></TableCell>
                    <TableCell className="text-[13px]">
                      {r.leave_type} · {r.applied_for}<br />{fmtDate(r.from_date)} – {fmtDate(r.to_date)} · {r.days}d
                    </TableCell>
                    <TableCell className="max-w-56 text-xs text-muted-foreground">
                      {status === 'pending' ? (
                        <>{r.reason && <TruncatedText>{`Reason: ${r.reason}`}</TruncatedText>}{r.applied_at && <div>Applied on {fmtDayTime(r.applied_at)}</div>}</>
                      ) : (
                        <>{r.acted_at && <div>{fmtDayTime(r.acted_at)}{r.actor_name ? ` · ${r.actor_name}` : ''}</div>}{r.comments && <TruncatedText>{`Comment: ${r.comments}`}</TruncatedText>}</>
                      )}
                    </TableCell>
                    <TableCell><Badge>{r.level}</Badge></TableCell>
                    <TableCell className="text-right"><Button asChild size="xs" variant="ghost"><Link to={`/leave/${r.leave_id}`} onClick={onClose}>View</Link></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default function ApproverOverview() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<{ key: string; status: keyof typeof STATUS } | null>(null)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const latest = useRef(0)

  const filters = new URLSearchParams()
  for (const k of ['approver_id', 'from_date', 'to_date', 'q']) if (sp.get(k)) filters.set(k, sp.get(k)!)
  const fq = filters.toString()
  // The popup gets the same date range as the table behind it.
  const dateQs = ['from_date', 'to_date'].filter((k) => sp.get(k)).map((k) => `&${k}=${sp.get(k)}`).join('')

  useEffect(() => {
    const id = ++latest.current
    api<Overview>(`/api/app/leave/approver-overview/?${fq}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load the overview.') })
  }, [fq])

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

  const reset = () => { setSearch(''); setSp({ view: 'approver_overview' }, { replace: true }) }

  return (
    <>
      <Card className="mb-4 p-4">
        <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1.5fr_auto]">
          <div className="grid gap-1.5">
            <span className="text-[13px] font-medium">Approver</span>
            <Select value={sp.get('approver_id') || ALL} onValueChange={(v) => set({ approver_id: v === ALL ? '' : v })}>
              <SelectTrigger aria-label="Approver"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Approvers</SelectItem>
                {(data?.approvers ?? []).map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5"><span className="text-[13px] font-medium">From</span><Input type="date" aria-label="From" value={sp.get('from_date') ?? ''} onChange={(e) => set({ from_date: e.target.value })} /></div>
          <div className="grid gap-1.5"><span className="text-[13px] font-medium">To</span><Input type="date" aria-label="To" value={sp.get('to_date') ?? ''} onChange={(e) => set({ to_date: e.target.value })} /></div>
          <div className="grid gap-1.5"><span className="text-[13px] font-medium">Search approver</span><Input aria-label="Search approver" placeholder="Search by approver name…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Button variant="ghost" onClick={reset}>Reset</Button>
        </div>
      </Card>

      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!data && !error && <Skeleton className="h-64 w-full" />}
      {data && (
        <>
          <Chart rows={data.rows} />
          <Card className="overflow-hidden p-0">
            <div className="border-b px-4 py-3 text-xs text-muted-foreground">{data.rows.length} approver(s)</div>
            {data.rows.length === 0 ? (
              <div className="p-6"><EmptyState icon={<InboxIcon />} title="No leave activity found for the selected filters." /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Approver</TableHead>
                    <TableHead className="text-right">Pending</TableHead><TableHead className="text-right">Approved</TableHead>
                    <TableHead className="text-right">Rejected</TableHead><TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.rows.map((r) => (
                    <TableRow key={r.key}>
                      <TableCell><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.subtitle}</div></TableCell>
                      <TableCell className="text-right"><Count n={r.pending} tone="text-warning" onClick={() => setOpen({ key: r.key, status: 'pending' })} /></TableCell>
                      <TableCell className="text-right"><Count n={r.approved} tone="text-success" onClick={() => setOpen({ key: r.key, status: 'approved' })} /></TableCell>
                      <TableCell className="text-right"><Count n={r.rejected} tone="text-destructive" onClick={() => setOpen({ key: r.key, status: 'rejected' })} /></TableCell>
                      <TableCell className="text-right font-semibold">{r.total}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </>
      )}
      {open && <DetailDialog approver={open.key} status={open.status} qs={dateQs} onClose={() => setOpen(null)} />}
    </>
  )
}
