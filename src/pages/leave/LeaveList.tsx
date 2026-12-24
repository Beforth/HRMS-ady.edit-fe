import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CalendarIcon, DownloadIcon, PlusIcon, SearchIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate, fmtDay, fmtTime } from '@/lib/format'
import { useAuth } from '@/auth/AuthProvider'
import { PERM } from '@/nav'
import { BulkDialog } from '@/components/bulk/BulkDialog'
import { PeekPanel } from '@/components/shared'
import { StatusBadge } from './StatusBadge'
import LeaveExport from './LeaveExport'
import LeaveReview from './LeaveReview'
import type { Choice, LeaveList as ListResponse, LeaveRow } from './types'

const SELECTABLE = ['pending-approvals', 'all-leaves', 'all-requests']
const ALL = '__all__'   // Radix Select cannot hold an empty value

function FilterSelect({ label, value, onChange, options, all }: { label: string; value: string; onChange: (v: string) => void; options: Choice[]; all: string }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[13px] font-medium">{label}</span>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
        <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{all}</SelectItem>
          {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

const person = (r: LeaveRow) => (
  <div>
    <div className="font-medium">{r.employee.name}</div>
    {r.employee.department && <div className="text-xs text-muted-foreground">{r.employee.department}</div>}
  </div>
)
const dates = (r: LeaveRow) => (
  <div>
    <div>{fmtDate(r.from_date)} to {fmtDate(r.to_date)}</div>
    <div className="text-xs text-muted-foreground">{r.days} days ({r.applied_for.label})</div>
  </div>
)
const type = (r: LeaveRow) => (
  <div>
    <div className="font-medium">{r.leave_type.label}</div>
    <div className="text-xs text-muted-foreground">({r.concept})</div>
  </div>
)
const when = (iso?: string | null) => iso
  ? <div><div>{fmtDay(iso)}</div><div className="text-xs text-muted-foreground">{fmtTime(iso)}</div></div>
  : <span className="text-muted-foreground">—</span>
const stage = (r: LeaveRow) => (
  <div>
    <div className="font-medium">{r.stage_name}</div>
    {r.comments && <div className="text-xs text-muted-foreground">“{r.comments}”</div>}
  </div>
)

interface Col { head: string; cell: (r: LeaveRow) => React.ReactNode }
const COLUMNS: Record<string, Col[]> = {
  'my-requests': [
    { head: 'Leave Type', cell: (r) => <span className="font-medium">{r.leave_type.label} ({r.concept})</span> },
    { head: 'Dates', cell: (r) => <>{fmtDate(r.from_date)} to {fmtDate(r.to_date)}</> },
    { head: 'Duration', cell: (r) => <>{r.days} days ({r.applied_for.label})</> },
    { head: 'Status', cell: (r) => <StatusBadge row={r} /> },
    { head: 'Current Approver', cell: (r) => r.current_approver ?? 'None' },
  ],
  'pending-approvals': [
    { head: 'Employee', cell: (r) => <span className="font-medium">{r.employee.name}</span> },
    { head: 'Leave Type', cell: (r) => r.leave_type.label },
    { head: 'Dates', cell: (r) => <>{fmtDate(r.from_date)} to {fmtDate(r.to_date)}</> },
    { head: 'Duration', cell: (r) => <>{r.days} days</> },
    { head: 'Status', cell: (r) => <StatusBadge row={r} showStage /> },
  ],
  'approved-history': [
    { head: 'Employee', cell: person },
    { head: 'Leave Type', cell: type },
    { head: 'Dates & Duration', cell: dates },
    { head: 'Approved By', cell: (r) => <span className="font-medium text-success">{r.approved_by}</span> },
    { head: 'Approved Date & Time', cell: (r) => when(r.approved_at) },
    { head: 'Stage / Comments', cell: stage },
  ],
  'all-leaves': [
    { head: 'Employee', cell: person },
    { head: 'Leave Type', cell: type },
    { head: 'Dates & Duration', cell: dates },
    { head: 'Status', cell: (r) => <StatusBadge row={r} showStage /> },
    { head: 'Actioned Date & Time', cell: (r) => when(r.actioned_at) },
    { head: 'Stage / Comments', cell: stage },
  ],
  'all-requests': [
    { head: 'Employee', cell: (r) => <span className="font-medium">{r.employee.name}</span> },
    { head: 'Leave Type', cell: (r) => r.leave_type.label },
    { head: 'Dates', cell: (r) => <>{fmtDate(r.from_date)} to {fmtDate(r.to_date)}</> },
    { head: 'Duration', cell: (r) => <>{r.days} days</> },
    { head: 'Status', cell: (r) => <StatusBadge row={r} /> },
    { head: 'Approver', cell: (r) => r.current_approver ?? 'None' },
  ],
}
const EMPTY: Record<string, string> = {
  'my-requests': 'You have not submitted any leave requests.',
  'pending-approvals': 'No pending leave requests.',
  'approved-history': 'No approved leave records found in history.',
  'all-leaves': 'No leave requests found.',
  'all-requests': 'No leave applications exist in the system.',
}

export default function LeaveList() {
  const { can } = useAuth()
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<ListResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [bulk, setBulk] = useState<'approve' | 'reject' | null>(null)
  const [exporting, setExporting] = useState(false)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [openId, setOpenId] = useState<number | null>(null)
  const [rev, setRev] = useState(0)
  const latest = useRef(0)

  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<ListResponse>(`/api/app/leave/requests/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError(''); setSelected(new Set()) } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load leave requests.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])

  const set = (changes: Record<string, string>, keepPage = false) => {
    const next = new URLSearchParams(sp)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!keepPage) next.delete('page')
    setSp(next, { replace: true })
  }

  // Search waits for a short pause in typing.
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const tab = data?.tab ?? sp.get('tab') ?? 'my-requests'
  useEffect(() => { setOpenId(null) }, [tab])
  const rows = useMemo(() => data?.rows ?? [], [data])
  const at = openId === null ? -1 : rows.findIndex((r) => r.id === openId)
  const goTo = (i: number) => { const r = rows[i]; if (r) setOpenId(r.id) }
  /** After approve / reject / cancel in the panel: on the pending tab the request leaves the list, so show the next one. */
  const afterAct = () => {
    const next = rows[at + 1] ?? rows[at - 1]
    if (tab === 'pending-approvals') setOpenId(next?.id ?? null); else setRev((n) => n + 1)
    load()
  }
  const cols = COLUMNS[tab] ?? COLUMNS['my-requests']
  const selectable = SELECTABLE.includes(tab)
  const actionable = useMemo(() => (data?.rows ?? []).filter((r) => r.actionable).map((r) => r.id), [data])
  const allTicked = actionable.length > 0 && actionable.every((id) => selected.has(id))
  const toggle = (id: number) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <>
      <PageHeader
        title="Leave Management"
        description="Track and manage employee leave requests."
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => setExporting(true)}><DownloadIcon /> Export</Button>
            {can(...PERM.leaveApply) && (
              <Button asChild size="sm"><Link to="/leave/apply"><PlusIcon /> Apply for Leave</Link></Button>
            )}
          </>
        }
      />

      <Card className="mb-4 p-4">
        <div className="peek-narrow grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1.7fr]">
          <div className="grid gap-1.5">
            <label htmlFor="leave-search" className="text-[13px] font-medium">Search</label>
            <Input id="leave-search" leftIcon={<SearchIcon />} placeholder="Reason or employee…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <FilterSelect label="Status" all="All statuses" value={sp.get('status') ?? ''} onChange={(v) => set({ status: v })} options={data?.filters.status ?? []} />
          <FilterSelect label="Leave type" all="All types" value={sp.get('leave_type') ?? ''} onChange={(v) => set({ leave_type: v })} options={data?.filters.leave_type ?? []} />
          <div className="grid gap-1.5">
            <span className="text-[13px] font-medium">Dates</span>
            <div className="flex items-center gap-2">
              <Input type="date" aria-label="From date" value={sp.get('from_date') ?? ''} onChange={(e) => set({ from_date: e.target.value })} />
              <Input type="date" aria-label="To date" value={sp.get('to_date') ?? ''} onChange={(e) => set({ to_date: e.target.value })} />
            </div>
          </div>
        </div>
      </Card>

      {data && (
        <div className="mb-3 overflow-x-auto">
          <Segmented
            value={tab}
            onValueChange={(v) => set({ tab: v === 'my-requests' ? '' : v })}
            options={data.tabs.map((t) => ({ value: t.key, label: <>{t.label} <span className="text-muted-foreground">{t.count}</span></> }))}
          />
        </div>
      )}

      {error && <Alert variant="danger" title={error} className="mb-3" />}

      {selectable && selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border bg-accent px-3 py-2">
          <span className="text-[13px] font-medium">{selected.size} selected</span>
          <Button size="sm" onClick={() => setBulk('approve')}>Approve</Button>
          <Button size="sm" variant="destructive" onClick={() => setBulk('reject')}>Reject</Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        {loading && !data ? (
          <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : data && data.rows.length === 0 ? (
          <div className="p-6"><EmptyState icon={<CalendarIcon />} title={EMPTY[tab]} /></div>
        ) : data ? (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <Table stickyHead>
              <TableHeader>
                <TableRow>
                  {selectable && (
                    <TableHead className="w-10">
                      <Checkbox aria-label="Select all on this page" checked={allTicked} disabled={actionable.length === 0}
                        onCheckedChange={(c) => setSelected(c ? new Set(actionable) : new Set())} />
                    </TableHead>
                  )}
                  {cols.map((c) => <TableHead key={c.head}>{c.head}</TableHead>)}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow
                    key={`${tab}-${r.id}-${r.approved_at ?? ''}`}
                    className="cursor-pointer"
                    data-state={r.id === openId ? 'selected' : undefined}
                    onClick={(e) => { if (!(e.target as HTMLElement).closest('button,a,input,label,[role=checkbox]')) setOpenId(r.id) }}
                  >
                    {selectable && (
                      <TableCell>
                        {r.actionable && <Checkbox aria-label="Select request" checked={selected.has(r.id)} onCheckedChange={() => toggle(r.id)} />}
                      </TableCell>
                    )}
                    {cols.map((c) => <TableCell key={c.head}>{c.cell(r)}</TableCell>)}
                    <TableCell className="text-right">
                      <Button size="xs" variant="ghost" onClick={() => setOpenId(r.id)}>{tab === 'pending-approvals' ? 'Review' : 'View'}</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                <span>Rows per page</span>
                <Select value={String(data.page.per_page)} onValueChange={(v) => set({ per_page: v })}>
                  <SelectTrigger aria-label="Rows per page" className="h-8 w-20"><SelectValue /></SelectTrigger>
                  <SelectContent>{data.page.per_page_choices.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                </Select>
                <span>{data.page.total} total</span>
              </div>
              {data.page.num_pages > 1 && (
                <Pagination page={data.page.number} pageCount={data.page.num_pages} onPageChange={(p) => set({ page: String(p) }, true)} />
              )}
            </div>
          </div>
        ) : null}
      </Card>

      {exporting && <LeaveExport filters={{ q: sp.get('q') ?? '', status: sp.get('status') ?? '', leave_type: sp.get('leave_type') ?? '', from_date: sp.get('from_date') ?? '', to_date: sp.get('to_date') ?? '' }} onClose={() => setExporting(false)} />}
      <PeekPanel
        open={openId !== null}
        label="Leave request"
        position={at >= 0 ? `${at + 1} of ${rows.length}` : undefined}
        onClose={() => setOpenId(null)}
        onPrev={at > 0 ? () => goTo(at - 1) : undefined}
        onNext={at >= 0 && at < rows.length - 1 ? () => goTo(at + 1) : undefined}
        fullHref={openId !== null ? `/leave/${openId}` : undefined}
      >
        {openId !== null && <LeaveReview key={`${openId}-${rev}`} id={openId} panel onDone={afterAct} />}
      </PeekPanel>
      {bulk && (
        <BulkDialog kind={bulk} ids={[...selected]} base="/leave" noun="leave request" onClose={(changed) => { setBulk(null); if (changed) load() }} />
      )}
    </>
  )
}
