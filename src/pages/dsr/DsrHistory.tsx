import { Tooltip } from '@/components/ui/tooltip'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { CheckIcon, ClipboardIcon, SearchIcon, EditIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { ApprovalStatus } from '@/components/shared/WaitingOn'
import { fmtClock, fmtDate } from '@/lib/format'
import { DsrActionDialog, DsrDetailDialog, DsrEditDialog, type DsrAction } from './DsrDialogs'
import DsrPending from './DsrPending'
import { DsrTabs } from './DsrTabs'
import { ExpenseTable } from './ExpenseTable'
import type { DsrHistory as History, DsrRow, ExpenseRow } from './types'
import { OutcomeBadge } from '@/components/shared'

const ALL = '__all__'
const dash = <span className="text-muted-foreground">—</span>
const tone = (s: string) => (s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : 'warning')

function FilterSelect({ label, value, onChange, options, all }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; all: string }) {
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

function Task({ r }: { r: DsrRow }) {
  const tags = r.dsr_type === 'outdoor' ? [r.visit_plan, r.reason_for_visit, r.appointment_status] : [r.department, r.task_type]
  return (
    <div className="min-w-48">
      <div className="mb-1 flex flex-wrap gap-1">{tags.filter(Boolean).map((t) => <Badge key={t}>{t}</Badge>)}</div>
      <div className="font-medium leading-snug">{r.task}</div>
      {r.dsr_type === 'outdoor' && r.meeting_output && <p className="mt-0.5 text-xs italic text-muted-foreground">{r.meeting_output}</p>}
    </div>
  )
}

export default function DsrPage() {
  const [sp, setSp] = useSearchParams()
  const onTab = (key: string) => { const n = new URLSearchParams(); n.set('dsr_type', key); setSp(n, { replace: true }) }
  return (
    <>
      <PageHeader title="DSR History" description="Daily Service Reports, with their approval status." />
      {sp.get('dsr_type') === 'pending' ? <DsrPending onTab={onTab} /> : <DsrList onTab={onTab} />}
    </>
  )
}

function DsrList({ onTab }: { onTab: (key: string) => void }) {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<History | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const latest = useRef(0)

  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<History>(`/api/app/dsr/history/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load DSRs.') })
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

  useEffect(() => { setSearch(sp.get('q') ?? '') }, [sp])
  const tab = data?.tab ?? 'indoor'
  const isExpense = (data?.tab ?? sp.get('dsr_type')) === 'expense'
  const dsrRows = (isExpense ? [] : (data?.rows ?? [])) as DsrRow[]
  const all = data?.can_view_all ?? false

  const [action, setAction] = useState<DsrAction | null>(null)
  const [editing, setEditing] = useState<DsrRow | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const act = (kind: DsrAction['kind'], r: DsrRow | ExpenseRow) => setAction({ kind, id: r.id, name: r.employee.name, date: r.date, expense: isExpense })
  const showActions = dsrRows.some((r) => r.can_edit || r.can_approve || r.can_delete)

  return (
    <>
      <Card className="mb-4 p-4">
        <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr_1.2fr]">
          <div className="grid gap-1.5">
            <label htmlFor="dsr-search" className="text-[13px] font-medium">Search</label>
            <Input id="dsr-search" leftIcon={<SearchIcon />} placeholder="Task, client, contact, employee…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isExpense ? (
            <div className="grid gap-1.5"><span className="text-[13px] font-medium">Date</span><Input type="date" aria-label="Date" value={sp.get('filter_date') ?? ''} onChange={(e) => set({ filter_date: e.target.value })} /></div>
          ) : (
            <>
              <div className="grid gap-1.5"><span className="text-[13px] font-medium">From</span><Input type="date" aria-label="From date" value={sp.get('filter_from') ?? ''} onChange={(e) => set({ filter_from: e.target.value })} /></div>
              <div className="grid gap-1.5"><span className="text-[13px] font-medium">To</span><Input type="date" aria-label="To date" value={sp.get('filter_to') ?? ''} onChange={(e) => set({ filter_to: e.target.value })} /></div>
            </>
          )}
          <FilterSelect label="Status" all="All statuses" value={sp.get('filter_status') ?? ''} onChange={(v) => set({ filter_status: v })} options={data?.filters.status ?? []} />
          {all && (
            <FilterSelect label="Employee" all="All employees" value={sp.get('employee_id') ?? ''} onChange={(v) => set({ employee_id: v })}
              options={(data?.filters.employees ?? []).map((e) => ({ value: String(e.id), label: e.name }))} />
          )}
        </div>
      </Card>

      {data && <DsrTabs tabs={data.tabs} value={tab} onChange={onTab} />}

      {error && <Alert variant="danger" title={error} className="mb-3" />}

      <Card className="overflow-hidden p-0">
        {loading && !data ? (
          <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : data && data.rows.length === 0 ? (
          <div className="p-6"><EmptyState icon={<ClipboardIcon />} title={isExpense ? 'No expense reports found.' : 'No DSR entries found.'} /></div>
        ) : data ? (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            {isExpense ? (
              <ExpenseTable rows={data.rows as ExpenseRow[]} fields={data.amount_fields ?? []} showEmployee={all} onAct={act} />
            ) : (
            <div className="overflow-x-auto">
              <Table stickyHead>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    {all && <TableHead>Employee</TableHead>}
                    <TableHead>Task Details</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Contact Person</TableHead>
                    <TableHead>Contact No</TableHead>
                    <TableHead>Mail Id</TableHead>
                    <TableHead>Call for</TableHead>
                    <TableHead>Remark / Details</TableHead>
                    <TableHead>Next Follow-up</TableHead>
                    {showActions && <TableHead className="text-right">Action</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dsrRows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap font-medium"><Tooltip content="View details"><button type="button" className="text-left hover:text-primary hover:underline" onClick={() => setViewing(r.id)}>{fmtDate(r.date)}</button></Tooltip></TableCell>
                      {all && <TableCell><div className="font-medium">{r.employee.name}</div><div className="text-xs text-muted-foreground">{r.employee.emp_id || 'Staff'}</div></TableCell>}
                      <TableCell><Task r={r} /></TableCell>
                      <TableCell className="whitespace-nowrap">
                        {r.start_time && r.end_time && <div className="text-xs font-semibold">{fmtClock(r.start_time)} - {fmtClock(r.end_time)}</div>}
                        <div className={r.start_time ? 'text-[11px] text-muted-foreground' : ''}>{r.hours_text}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap" title={r.status.value === 'rejected' ? r.rejection_reason || 'Rejected' : r.status.label}>
                        <ApprovalStatus status={r.status.value} on={r.waiting_on} approvals={r.approvals}><OutcomeBadge value={r.status.value} variant={tone(r.status.value)} label={r.status.value === 'pending_approval' ? 'Pending' : r.status.label} /></ApprovalStatus>
                      </TableCell>
                      <TableCell>{r.contact_person || dash}</TableCell>
                      <TableCell className="whitespace-nowrap">{r.contact_number || dash}</TableCell>
                      <TableCell className="break-all">{r.mail_id ? <a className="text-primary hover:underline" href={`mailto:${r.mail_id}`}>{r.mail_id}</a> : dash}</TableCell>
                      <TableCell>{r.call_for || dash}</TableCell>
                      <TableCell className="max-w-56 text-muted-foreground">{r.remarks || dash}</TableCell>
                      <TableCell className="whitespace-nowrap">{r.next_follow_up ? <Badge variant="info">{fmtDate(r.next_follow_up)}</Badge> : dash}</TableCell>
                      {showActions && (
                        <TableCell className="whitespace-nowrap text-right">
                          {r.can_edit && <Button size="xs" variant="ghost" title="Edit" onClick={() => setEditing(r)}><EditIcon /></Button>}
                          {r.can_approve && <Button size="xs" variant="ghost" title="Approve" onClick={() => act('approve', r)}><CheckIcon /></Button>}
                          {r.can_approve && <Button size="xs" variant="ghost" title="Reject" onClick={() => act('reject', r)}><XIcon /></Button>}
                          {r.can_delete && <Button size="xs" variant="ghost" title="Delete" onClick={() => act('delete', r)}><TrashIcon /></Button>}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            )}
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
        ) : null}
      </Card>
      {editing && <DsrEditDialog row={editing} onClose={(changed) => { setEditing(null); if (changed) load() }} />}
      {viewing !== null && <DsrDetailDialog id={viewing} onClose={() => setViewing(null)} />}
      {action && <DsrActionDialog action={action} onClose={(changed) => { setAction(null); if (changed) load() }} />}
    </>
  )
}
