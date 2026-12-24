import { AutoStat, BulkBar, StatGrid } from '@/components/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { toast } from '@/components/ui/toast'
import EmployeeExport from './EmployeeExport'
import SendOnboarding from './SendOnboarding'
import ImportDialog from '@/components/ImportDialog'
import { DownloadIcon, MailIcon, PrinterIcon, UploadIcon, EditIcon, EyeIcon, KeyIcon, PlusIcon, SearchIcon, TrashIcon, UserPlusIcon, UsersIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { PERM } from '@/nav'
import { useAuth } from '@/auth/AuthProvider'

interface Choice { value: string; label: string }
interface Row { id: number; emp_id: string; name: string; department: string; designation: string; company: string; status: Choice }
interface Stats { total: number; by_status: Record<string, number>; joined_this_month: number }
interface List {
  stats: Stats
  rows: Row[]
  page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
  filters: { status: Choice[]; companies: { id: number; name: string }[]; sort: Choice[] }
}
interface Detail {
  full_name: string; emp_id: string; email: string; company_email: string; personal_email: string; phone_number: string; phone_number_2: string
  department: string; designation: string; company: string; date_joined: string; date_of_birth: string; blood_group: string; gender: string
  marital_status: string; national_id: string; present_address: string; permanent_address: string; status_display: string
  work_team_display: string; notes: string
}

const ALL = '__all__'
const tone = (s: string) => (s === 'active' ? 'success' : s === 'on_notice' ? 'warning' : 'default')
const dash = <span className="text-muted-foreground">—</span>

function DetailDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const [d, setD] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api<Detail>(`/api/app/employees/${id}/`).then(setD).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
  }, [id])
  const line = (label: string, v?: string) => (
    <div className="grid grid-cols-[9rem_1fr] gap-2 text-sm"><span className="text-muted-foreground">{label}</span><span className="break-words">{v && v !== '-' ? v : '—'}</span></div>
  )
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{d?.full_name ?? 'Employee'}</DialogTitle>
          <DialogDescription>{d ? `${d.emp_id !== '-' ? d.emp_id + ' · ' : ''}${d.designation !== '-' ? d.designation : 'No designation'} · ${d.status_display}` : ' '}</DialogDescription>
        </DialogHeader>
        {error && <Alert variant="danger" title={error} />}
        {!d && !error && <Skeleton className="h-48 w-full" />}
        {d && (
          <div className="grid gap-1.5">
            {line('Company', d.company)}{line('Department', d.department)}{line('Work team', d.work_team_display)}
            {line('Date joined', d.date_joined)}{line('Date of birth', d.date_of_birth)}{line('Gender', d.gender)}{line('Marital status', d.marital_status)}{line('Blood group', d.blood_group)}
            {line('Email', d.email)}{line('Company email', d.company_email)}{line('Personal email', d.personal_email)}
            {line('Phone', d.phone_number)}{line('Alternate phone', d.phone_number_2)}{line('National ID', d.national_id)}
            {line('Present address', d.present_address)}{line('Permanent address', d.permanent_address)}{line('Notes', d.notes)}
          </div>
        )}
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type Action = { kind: 'delete'; ids: number[]; names: string[] } | { kind: 'password'; id: number; name: string }

/** Delete (one or many) and set-password dialogs. Both ask first; the server has the final say. */
function ActionDialog({ action, onClose }: { action: Action; onClose: (changed: boolean) => void }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const del = action.kind === 'delete'
  async function go() {
    setBusy(true); setError('')
    try {
      const r = del
        ? await api<{ message: string }>(action.ids.length === 1 ? `/api/app/employees/${action.ids[0]}/delete/` : '/api/app/employees/bulk-delete/', { method: 'POST', body: action.ids.length === 1 ? {} : { ids: action.ids } })
        : await api<{ message: string }>(`/api/app/employees/${action.id}/password/`, { method: 'POST', body: { password } })
      toast.success(r.message)
      onClose(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }
  const count = del ? action.names.length : 1
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{del ? (count === 1 ? 'Delete employee?' : `Delete ${count} employees?`) : `Set password for ${action.kind === 'password' ? action.name : ''}`}</DialogTitle>
          <DialogDescription>
            {del ? (count === 1 ? `${action.names[0]} will be removed from the employee list. This cannot be undone.` : `These ${count} people will be removed from the employee list. This cannot be undone.`) : 'They can log in with this password straight away. At least 6 characters.'}
          </DialogDescription>
        </DialogHeader>
        {del && count > 1 && <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-sm">{action.names.map((n, i) => <li key={i}>{n}</li>)}</ul>}
        {!del && <Field label="New password" htmlFor="emp-newpw"><PasswordInput id="emp-newpw" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button>
          <Button variant={del ? 'destructive' : 'primary'} disabled={busy || (!del && password.trim().length < 6)} onClick={() => void go()}>{busy ? 'Working…' : del ? 'Delete' : 'Set password'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Employees() {
  const [sp, setSp] = useSearchParams()
  const { can } = useAuth()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [open, setOpen] = useState<number | null>(null)
  const [picked, setPicked] = useState<Record<number, string>>({})
  const [action, setAction] = useState<Action | null>(null)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [sending, setSending] = useState(false)
  const latest = useRef(0)

  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/employees/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load employees.') })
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

  const status = sp.get('status') || 'active'
  const canDelete = can(...PERM.employeeDelete)
  const canSend = can('onboarding.send')
  const canSelect = true   // anyone who can see the list can tick people to print them
  const canEdit = can(...PERM.employeeEdit)
  const pickedIds = Object.keys(picked).map(Number)
  const pageIds = data?.rows.map((r) => r.id) ?? []
  const allOnPage = pageIds.length > 0 && pageIds.every((i) => i in picked)
  const togglePage = () => setPicked((p) => {
    const n = { ...p }
    if (allOnPage) pageIds.forEach((i) => delete n[i]); else data?.rows.forEach((r) => { n[r.id] = r.name })
    return n
  })
  const toggleOne = (r: Row) => setPicked((p) => { const n = { ...p }; if (r.id in n) delete n[r.id]; else n[r.id] = r.name; return n })

  return (
    <>
      <PageHeader title="All Employees" description="Everyone in the company, with their department, designation and status."
        actions={<>
          {can('employee.import') && <Button size="sm" variant="outline" onClick={() => setImporting(true)}><UploadIcon /> Import</Button>}
          {can('employee.export') && <Button size="sm" variant="outline" onClick={() => setExporting(true)}><DownloadIcon /> Export</Button>}
          {can(...PERM.employeeCreate) && <Button asChild size="sm"><Link to="/employees/new"><PlusIcon /> Add Employee</Link></Button>}
        </>} />
      {data && <StatGrid>
        <AutoStat label="Total employees" value={data.stats.total} tip="Everyone on record, whatever the search or status below says." />
        <AutoStat label="Active" value={data.stats.by_status.active ?? 0} tip="Currently working here." />
        <AutoStat label="On notice" value={data.stats.by_status.on_notice ?? 0} tip="Resigned and serving the notice period." />
        <AutoStat label="Joined this month" value={data.stats.joined_this_month} tone="info" icon={<UserPlusIcon />} tip="Employees whose joining date is in the current month." />
      </StatGrid>}
      <Card className="mb-4 grid gap-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid min-w-64 flex-1 gap-1.5">
            <label htmlFor="emp-q" className="text-[13px] font-medium">Search</label>
            <Input id="emp-q" leftIcon={<SearchIcon />} placeholder="Name, ID, email, phone, department…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <span className="text-[13px] font-medium">Company</span>
            <Select value={sp.get('company') || ALL} onValueChange={(v) => set({ company: v === ALL ? '' : v })}>
              <SelectTrigger aria-label="Company" className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={ALL}>All companies</SelectItem>{(data?.filters.companies ?? []).map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <span className="text-[13px] font-medium">Sort by</span>
            <Select value={sp.get('sort') || 'recent'} onValueChange={(v) => set({ sort: v === 'recent' ? '' : v })}>
              <SelectTrigger aria-label="Sort by" className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>{(data?.filters.sort ?? [{ value: 'recent', label: 'Recently Added' }]).map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <Segmented value={status} onValueChange={(v) => set({ status: v === 'active' ? '' : v })}
          options={(data?.filters.status ?? [{ value: 'active', label: 'Active' }]).map((s) => ({ value: s.value, label: s.label }))} />
      </Card>

      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {canSelect && <BulkBar count={pickedIds.length} onClear={() => setPicked({})}>
          <Button size="sm" variant="outline" asChild><a href={`/employees/bulk-print/?ids=${pickedIds.join(',')}`} target="_blank" rel="noreferrer"><PrinterIcon /> Print selected</a></Button>
          {canSend && <Button size="sm" variant="outline" onClick={() => setSending(true)}><MailIcon /> Send onboarding form</Button>}
          {canDelete && <Button size="sm" variant="destructive" onClick={() => setAction({ kind: 'delete', ids: pickedIds, names: Object.values(picked) })}><TrashIcon /> Delete selected</Button>}
      </BulkBar>}
      <Card className="overflow-hidden p-0">
        {loading && !data ? (
          <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : data && data.rows.length === 0 ? (
          <div className="p-6"><EmptyState icon={<UsersIcon />} title="No employees found." /></div>
        ) : data ? (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <div className="overflow-x-auto">
              <Table stickyHead>
                <TableHeader>
                  <TableRow>{canSelect && <TableHead className="w-10"><Checkbox aria-label="Select all on this page" checked={allOnPage} onCheckedChange={togglePage} /></TableHead>}<TableHead>Emp ID</TableHead><TableHead>Name</TableHead><TableHead>Department</TableHead><TableHead className="hidden xl:table-cell">Designation</TableHead><TableHead>Status</TableHead><TableHead className="w-32" /></TableRow>
                </TableHeader>
                <TableBody>
                  {data.rows.map((r) => (
                    <TableRow key={r.id}>
                      {canSelect && <TableCell><Checkbox aria-label={`Select ${r.name}`} checked={r.id in picked} onCheckedChange={() => toggleOne(r)} /></TableCell>}
                      <TableCell className="whitespace-nowrap font-medium">{r.emp_id || dash}</TableCell>
                      <TableCell className="font-medium">{r.name}{r.designation && <div className="text-xs font-normal text-muted-foreground xl:hidden">{r.designation}</div>}</TableCell>
                      <TableCell>{r.department || dash}</TableCell>
                      <TableCell className="hidden xl:table-cell">{r.designation || dash}</TableCell>
                      <TableCell className="whitespace-nowrap"><Badge variant={tone(r.status.value)}>{r.status.label}</Badge></TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <Button size="xs" variant="ghost" title="View details" aria-label={`View ${r.name}`} onClick={() => setOpen(r.id)}><EyeIcon /></Button>
                        {canEdit && <Button size="xs" variant="ghost" title="Set password" aria-label={`Set password for ${r.name}`} onClick={() => setAction({ kind: 'password', id: r.id, name: r.name })}><KeyIcon /></Button>}
                        {canEdit && <Button asChild size="xs" variant="ghost" title="Edit" aria-label={`Edit ${r.name}`}><Link to={`/employees/${r.id}/edit`}><EditIcon /></Link></Button>}
                        <Button size="xs" variant="ghost" asChild><a href={`/employees/${r.id}/print/`} target="_blank" rel="noreferrer" aria-label={`Print ${r.name}`}><PrinterIcon /></a></Button>
                        {canDelete && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${r.name}`} onClick={() => setAction({ kind: 'delete', ids: [r.id], names: [r.name] })}><TrashIcon /></Button>}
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
        ) : null}
      </Card>
      {action && <ActionDialog action={action} onClose={(changed) => { setAction(null); if (changed) { setPicked({}); load() } }} />}
      {open !== null && <DetailDialog id={open} onClose={() => setOpen(null)} />}
      {exporting && <EmployeeExport filters={{ q: sp.get('q') ?? '', company: sp.get('company') ?? '', status, sort: sp.get('sort') || 'recent' }} onClose={() => setExporting(false)} />}
      {importing && <ImportDialog kind="employees" onClose={(done) => { setImporting(false); if (done) load() }} />}
      {sending && <SendOnboarding ids={pickedIds} names={Object.values(picked)} onClose={(sent) => { setSending(false); if (sent) setPicked({}) }} />}
    </>
  )
}
