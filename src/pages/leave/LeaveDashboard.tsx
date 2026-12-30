import { Tooltip, TruncatedText } from '@/components/ui/tooltip'
import { AutoStat } from '@/components/shared'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CalendarIcon, PlusIcon, SearchIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'
import { useAuth } from '@/auth/AuthProvider'
import { PERM } from '@/nav'
import { StatusBadge } from './StatusBadge'
import type { Dashboard, DashRow } from './types'

const short = (iso: string) => fmtDate(iso).slice(0, 5)   // dd/mm

function Kpi({ label, value, to }: { label: string; value: number; to?: string }) {
  return <AutoStat label={label} value={value} to={to} />
}

function RequestTable({ rows, withReason }: { rows: DashRow[]; withReason?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Employee</TableHead>
          <TableHead>Leave Type</TableHead>
          <TableHead>Dates</TableHead>
          <TableHead>Status</TableHead>
          {withReason && <><TableHead>Applied</TableHead><TableHead>Reason</TableHead></>}
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell>
              <div className="font-medium">{r.employee.name}</div>
              {withReason && <div className="text-xs text-muted-foreground">{r.employee.emp_id || '—'} • {r.employee.department ?? 'General'}</div>}
            </TableCell>
            <TableCell>{r.leave_type.label}</TableCell>
            <TableCell>
              {fmtDate(r.from_date)} – {fmtDate(r.to_date)}
              <span className="text-xs text-muted-foreground"> ({r.days}d)</span>
            </TableCell>
            <TableCell><StatusBadge row={r} /></TableCell>
            {withReason && <><TableCell>{fmtDate(r.applied_on)}</TableCell><TableCell className="max-w-56 truncate" title={r.reason}>{r.reason || '—'}</TableCell></>}
            <TableCell className="text-right"><Button asChild size="xs" variant="ghost"><Link to={`/leave/${r.id}`}>View</Link></Button></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default function LeaveDashboard() {
  const { can } = useAuth()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') ?? ''
  const [text, setText] = useState(q)
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState('')
  const latest = useRef(0)

  useEffect(() => {
    const id = ++latest.current
    api<Dashboard>(`/api/app/leave/dashboard/${q ? `?q=${encodeURIComponent(q)}` : ''}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load the dashboard.') })
  }, [q])

  useEffect(() => {
    if (text === q) return
    const t = setTimeout(() => setSp(text ? { q: text } : {}, { replace: true }), 350)
    return () => clearTimeout(t)
  }, [text, q, setSp])

  const actions = (
    <>
      {can(...PERM.leaveApply) && <Button asChild size="sm"><Link to="/leave/apply"><PlusIcon /> Apply for Leave</Link></Button>}
      <Button asChild size="sm" variant="outline"><Link to="/leave">View Requests</Link></Button>
    </>
  )
  if (error) return <><PageHeader title="Leave Dashboard" actions={actions} /><Alert variant="danger" title={error} /></>
  if (!data) return <div className="grid gap-3"><Skeleton className="h-8 w-64" /><Skeleton className="h-28 w-full" /><Skeleton className="h-64 w-full" /></div>

  const maxType = Math.max(1, data.kpis.total)
  return (
    <>
      <PageHeader title="Leave Dashboard" description="Overview of employee leaves, live roster on leave today, and leave history lookup." actions={actions} />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Applications" value={data.kpis.total} to="/leave?tab=all-leaves" />
        <Kpi label="Pending Approvals" value={data.kpis.pending} to="/leave?tab=pending-approvals" />
        <Kpi label="Approved Leaves" value={data.kpis.approved} to="/leave?tab=approved-history" />
        <Kpi label="On Leave Today" value={data.kpis.on_leave_today} />
      </div>

      <Card className="mb-4 p-4">
        <h2 className="mb-2 text-base font-semibold">Employee Leave History</h2>
        <Input leftIcon={<SearchIcon />} aria-label="Search leave history" placeholder="Search by name, employee ID or email…" value={text} onChange={(e) => setText(e.target.value)} />
        {data.search && (
          <div className="mt-4 border-t pt-4">
            <div className="mb-3 flex items-center gap-2">
              <h3 className="text-sm font-semibold">Search results for “{data.search.q}”</h3>
              <Badge variant="info">{data.search.total}</Badge>
            </div>
            {data.search.rows.length === 0
              ? <EmptyState icon={<SearchIcon />} title="No leave records found matching that search." />
              : <RequestTable rows={data.search.rows} withReason />}
            {data.search.total > data.search.rows.length && (
              <p className="mt-2 text-xs text-muted-foreground">Showing the latest {data.search.rows.length} of {data.search.total}. Narrow the search to see the rest.</p>
            )}
          </div>
        )}
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <div className="grid gap-4 xl:col-span-2">
          <Card className="p-0">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="flex items-center gap-2 text-base font-semibold">On Leave Today <Badge variant="info">{data.kpis.on_leave_today}</Badge></h2>
              <span className="text-xs text-muted-foreground">{fmtDate(data.today)}</span>
            </div>
            {data.on_leave_today.length === 0 ? (
              <div className="p-4"><EmptyState icon={<CalendarIcon />} title="All team members present — no employees are on leave today." /></div>
            ) : (
              <ul className="divide-y">
                {data.on_leave_today.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar name={r.employee.name} src={r.employee.picture ?? undefined} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{r.employee.name}</div>
                      <div className="text-xs text-muted-foreground">{r.employee.department ?? 'General'}</div>
                    </div>
                    <Badge variant="info">{r.leave_type}</Badge>
                    <span className="text-xs text-muted-foreground">Until {short(r.to_date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="text-base font-semibold">Recent Leave Requests</h2>
              <Button asChild size="xs" variant="ghost"><Link to="/leave">View All</Link></Button>
            </div>
            {data.recent.length === 0 ? <div className="p-4"><EmptyState icon={<CalendarIcon />} title="No recent leave applications." /></div> : <RequestTable rows={data.recent} />}
          </Card>
        </div>

        <div className="grid gap-4">
          {data.approvers.enabled && (
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold">Approver Summary</h2>
                {data.approvers.total > 0 && <Badge variant="info">{data.approvers.total}</Badge>}
              </div>
              {data.approvers.rows.length === 0 ? (
                <p className="text-sm text-muted-foreground">No approver activity yet.</p>
              ) : (
                <>
                  <div className="mb-1 grid grid-cols-[1fr_auto_auto_auto] gap-x-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <span /><Tooltip content="Pending"><span className="w-8 text-center">Pend</span></Tooltip><Tooltip content="Approved"><span className="w-8 text-center">Appr</span></Tooltip><Tooltip content="Rejected"><span className="w-8 text-center">Rej</span></Tooltip>
                  </div>
                  <ul className="grid gap-2">
                    {data.approvers.rows.map((a) => (
                      <li key={a.name} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-3 text-sm">
                        <div className="min-w-0">
                          <TruncatedText className="font-medium">{a.name}</TruncatedText>
                          {a.subtitle && <TruncatedText className="text-xs text-muted-foreground">{a.subtitle}</TruncatedText>}
                        </div>
                        <span className={`w-8 text-center ${a.pending ? 'text-warning' : 'text-muted-foreground/40'}`}>{a.pending}</span>
                        <span className={`w-8 text-center ${a.approved ? 'text-success' : 'text-muted-foreground/40'}`}>{a.approved}</span>
                        <span className={`w-8 text-center ${a.rejected ? 'text-destructive' : 'text-muted-foreground/40'}`}>{a.rejected}</span>
                      </li>
                    ))}
                  </ul>
                  {data.approvers.total > data.approvers.rows.length && (
                    <p className="mt-3 text-xs text-muted-foreground">Top {data.approvers.rows.length} of {data.approvers.total} approvers by total leaves.</p>
                  )}
                </>
              )}
            </Card>
          )}
          <Card className="p-4">
            <h2 className="mb-3 text-base font-semibold">Leave Distribution</h2>
            <div className="grid gap-3">
              {data.distribution.map((d) => (
                <div key={d.value}>
                  <div className="mb-1 flex justify-between text-[13px]"><span>{d.label} ({d.value})</span><span className="font-medium">{d.count}</span></div>
                  <Progress value={Math.round((d.count / maxType) * 100)} aria-label={d.label} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
