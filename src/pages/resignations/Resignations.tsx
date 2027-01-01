import { ApprovalStatus, type Waiting } from '@/components/shared/WaitingOn'
import { AutoStat, OutcomeBadge } from '@/components/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Pagination } from '@/components/ui/pagination'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import ImportDialog from '@/components/ImportDialog'
import { CheckIcon, DownloadIcon, EyeIcon, PlusIcon, SearchIcon, UploadIcon, XIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { useAuth } from '@/auth/AuthProvider'
import { PERM } from '@/nav'
import { fmtDate } from '@/lib/format'
import { ResignationDialog, type Target } from './ResignationDialogs'

export interface Actions { approve: boolean; reject: boolean; schedule_interview: boolean; handover: boolean }
interface Row {
  id: number; employee: { id: number; name: string; designation: string; picture: string }; resignation_date: string; last_working_day: string
  notice_period_days: number; status: string; status_display: string; waiting_on?: Waiting | null; approvals?: string[]; actions: Actions
}
interface List {
  rows: Row[]; page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
  stats: { total: number; pending: number; approved: number; rejected: number }; statuses: { value: string; label: string }[]
  can: { approve: boolean; reject: boolean; bulk: boolean }
}
export const statusTone = (s: string) => (s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : s === 'pending' ? 'warning' : 'default') as 'success' | 'danger' | 'warning' | 'default'

function BulkDialog({ action, ids, onClose }: { action: 'approve' | 'reject'; ids: number[]; onClose: (changed: boolean) => void }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function go() {
    if (action === 'reject' && !reason.trim()) return setError('Please give a reason for rejecting.')
    setBusy(true); setError('')
    try {
      const r = await api<{ done: number; failed: number; errors: string[] }>(`/api/app/resignations/bulk/${action}/`, { method: 'POST', body: { ids, reason } })
      if (r.failed) toast.error(`${r.done} done, ${r.failed} could not be ${action}d. ${r.errors.join(' ')}`); else toast.success(`${r.done} resignation${r.done === 1 ? '' : 's'} ${action}d.`)
      onClose(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{action === 'approve' ? 'Approve' : 'Reject'} {ids.length} resignation{ids.length === 1 ? '' : 's'}?</DialogTitle><DialogDescription>Only pending ones can be {action}d; others are skipped and reported.</DialogDescription></DialogHeader>
        {action === 'reject' && <Field label="Reason" required htmlFor="bk-reason"><Textarea id="bk-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button variant={action === 'reject' ? 'destructive' : 'primary'} disabled={busy} onClick={() => void go()}>{busy ? 'Working…' : action === 'approve' ? 'Approve' : 'Reject'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Resignations() {
  const { can } = useAuth()
  const [importing, setImporting] = useState(false)
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [target, setTarget] = useState<Target | null>(null)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [bulk, setBulk] = useState<'approve' | 'reject' | null>(null)
  const latest = useRef(0)
  const query = sp.toString()

  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/resignations/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load resignations.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])

  const set = (changes: Record<string, string>, keepPage = false) => {
    const next = new URLSearchParams(sp)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!keepPage) next.delete('page')
    setSp(next, { replace: true }); setPicked(new Set())
  }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const rows = data?.rows ?? []
  const pending = rows.filter((r) => r.status === 'pending')
  const allPending = pending.length > 0 && pending.every((r) => picked.has(r.id))
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n })
  const stat = (label: string, v?: number) => <AutoStat label={label} value={v ?? '—'} />
  const s = data?.stats

  return (
    <>
      <PageHeader title="Resignations" description="Resignations and the exit steps that follow."
        actions={<>
          {can('resignation.view_all') && <Button variant="outline" onClick={() => setImporting(true)}><UploadIcon /> Import</Button>}
          {can('resignation.view_all') && <Button variant="outline" asChild><a href="/resignations/export/?format=xlsx" download><DownloadIcon /> Export</a></Button>}
          {can(...PERM.resignationSubmit) && <Button asChild><Link to="/resignations/submit"><PlusIcon /> Submit resignation</Link></Button>}
        </>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stat('Total', s?.total)}{stat('Pending', s?.pending)}{stat('Approved', s?.approved)}{stat('Rejected', s?.rejected)}</div>
      <Card className="mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="grid min-w-60 flex-1 gap-1.5"><label htmlFor="rs-q" className="text-[13px] font-medium">Search</label><Input id="rs-q" leftIcon={<SearchIcon />} placeholder="Name or reason" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="grid gap-1.5"><span className="text-[13px] font-medium">Status</span>
          <Segmented value={sp.get('status') ?? ''} onValueChange={(v) => set({ status: v })} options={[{ value: '', label: 'All' }, ...(data?.statuses ?? []).map((x) => ({ value: x.value, label: x.label }))]} />
        </div>
      </Card>
      {data?.can.bulk && picked.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
          <span>{picked.size} selected</span>
          {data.can.approve && <Button size="sm" onClick={() => setBulk('approve')}><CheckIcon /> Approve</Button>}
          {data.can.reject && <Button size="sm" variant="destructive" onClick={() => setBulk('reject')}><XIcon /> Reject</Button>}
          <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>Clear</Button>
        </div>
      )}
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !data ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No resignations found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    {data.can.bulk && <TableHead className="w-10"><Checkbox aria-label="Select all pending on this page" checked={allPending} onCheckedChange={(v) => setPicked(v === true ? new Set(pending.map((r) => r.id)) : new Set())} /></TableHead>}
                    <TableHead>Employee</TableHead><TableHead>Resigned on</TableHead><TableHead>Last working day</TableHead><TableHead>Notice</TableHead><TableHead>Status</TableHead><TableHead className="w-44" />
                  </TableRow></TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        {data.can.bulk && <TableCell>{r.status === 'pending' && <Checkbox aria-label={`Select ${r.employee.name}`} checked={picked.has(r.id)} onCheckedChange={() => toggle(r.id)} />}</TableCell>}
                        <TableCell><div className="font-medium">{r.employee.name}</div><div className="text-xs text-muted-foreground">{r.employee.designation}</div></TableCell>
                        <TableCell className="whitespace-nowrap">{fmtDate(r.resignation_date)}</TableCell>
                        <TableCell className="whitespace-nowrap">{fmtDate(r.last_working_day) || '—'}</TableCell>
                        <TableCell className="whitespace-nowrap">{r.notice_period_days} days</TableCell>
                        <TableCell><ApprovalStatus status={r.status} on={r.waiting_on} approvals={r.approvals}><OutcomeBadge value={r.status} variant={statusTone(r.status)} label={r.status_display} /></ApprovalStatus></TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <Button size="xs" variant="ghost" asChild title="View" aria-label={`View ${r.employee.name}`}><Link to={`/resignations/${r.id}`}><EyeIcon /></Link></Button>
                          {r.actions.approve && <Button size="xs" variant="ghost" title="Approve" aria-label={`Approve ${r.employee.name}`} onClick={() => setTarget({ id: r.id, name: r.employee.name, kind: 'approve' })}><CheckIcon /></Button>}
                          {r.actions.reject && <Button size="xs" variant="ghost" title="Reject" aria-label={`Reject ${r.employee.name}`} onClick={() => setTarget({ id: r.id, name: r.employee.name, kind: 'reject' })}><XIcon /></Button>}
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
      {target && <ResignationDialog target={target} onClose={(c) => { setTarget(null); if (c) load() }} />}
      {bulk && <BulkDialog action={bulk} ids={[...picked]} onClose={(c) => { setBulk(null); if (c) { setPicked(new Set()); load() } }} />}
      {importing && <ImportDialog kind="resignations" onClose={(done) => { setImporting(false); if (done) load() }} />}
    </>
  )
}
