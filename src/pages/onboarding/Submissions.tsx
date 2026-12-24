import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Pagination } from '@/components/ui/pagination'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EyeIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'
import { OutcomeBadge } from '@/components/shared'

export interface Sub {
  id: number; name: string; emp_id: string; email: string; status: string; status_display: string
  submitted_at: string; sent_at: string; reviewed_by: string; reviewed_at: string
}
export interface Caps { view: boolean; approve: boolean; send: boolean }
interface List { rows: Sub[]; page: number; page_count: number; total: number; per_page: number; caps: Caps }
export const subTone = (s: string) => (s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : 'warning') as 'success' | 'danger' | 'warning'
const STATUS = [{ value: '', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function LinkDialog({ onClose }: { onClose: () => void }) {
  const [empId, setEmpId] = useState('')
  const [joined, setJoined] = useState('')
  const [link, setLink] = useState('')
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    if (!empId.trim()) return setError('Employee ID is required.')
    setBusy(true); setError('')
    try {
      const r = await api<{ link: string; message: string }>('/api/app/onboarding/create-link/', { method: 'POST', body: { emp_id: empId.trim(), date_joined: joined } })
      setLink(r.link); setInfo(r.message)
    } catch (e) { setError(msg(e)) } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create onboarding link</DialogTitle><DialogDescription>Make a form link for a new joiner. Copy it and send it yourself.</DialogDescription></DialogHeader>
        {!link ? (
          <div className="grid gap-3">
            <Field label="Employee ID" required htmlFor="ol-id"><Input id="ol-id" value={empId} onChange={(e) => setEmpId(e.target.value)} /></Field>
            <Field label="Joining date" hint="Optional. Today if empty." htmlFor="ol-dj"><Input id="ol-dj" type="date" value={joined} onChange={(e) => setJoined(e.target.value)} /></Field>
          </div>
        ) : (
          <div className="grid gap-2"><p className="text-sm text-muted-foreground">{info}</p><Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Onboarding link" /></div>
        )}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{link ? 'Close' : 'Cancel'}</Button>
          {link ? <Button onClick={() => void navigator.clipboard.writeText(link).then(() => toast.success('Link copied.'))}>Copy link</Button>
            : <Button disabled={busy} onClick={() => void go()}>{busy ? 'Creating…' : 'Create link'}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Submissions() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [linkOpen, setLinkOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)
  const query = sp.toString()

  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/onboarding/submissions/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(msg(e)) })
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
  const caps = data?.caps
  const all = rows.length > 0 && rows.every((r) => picked.has(r.id))
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n })
  async function del() {
    setBusy(true)
    try {
      const r = await api<{ message: string }>('/api/app/onboarding/submissions/bulk-delete/', { method: 'POST', body: { ids: [...picked] } })
      toast.success(r.message); setDelOpen(false); setPicked(new Set()); load()
    } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Onboarding Submissions" description="Forms filled in by new joiners. Approving saves the details to the employee profile."
        actions={caps?.send ? <Button onClick={() => setLinkOpen(true)}><PlusIcon /> Create link</Button> : undefined} />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search name, email or ID" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <Segmented value={sp.get('status') ?? ''} onValueChange={(v) => set({ status: v })} options={STATUS} />
        {caps?.approve && picked.size > 0 && <Button variant="destructive" size="sm" onClick={() => setDelOpen(true)}><TrashIcon /> Delete {picked.size}</Button>}
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !data ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No submissions found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    {caps?.approve && <TableHead className="w-10"><Checkbox aria-label="Select all on this page" checked={all} onCheckedChange={(v) => setPicked(v === true ? new Set(rows.map((r) => r.id)) : new Set())} /></TableHead>}
                    <TableHead>Employee</TableHead><TableHead>Status</TableHead><TableHead>Submitted</TableHead><TableHead>Reviewed by</TableHead><TableHead className="w-16" />
                  </TableRow></TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        {caps?.approve && <TableCell><Checkbox aria-label={`Select ${r.name}`} checked={picked.has(r.id)} onCheckedChange={() => toggle(r.id)} /></TableCell>}
                        <TableCell><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.emp_id}{r.email ? ` · ${r.email}` : ''}</div></TableCell>
                        <TableCell><OutcomeBadge value={r.status} variant={subTone(r.status)} label={r.status_display} /></TableCell>
                        <TableCell className="whitespace-nowrap">{r.submitted_at ? fmtDayTime(r.submitted_at) : 'Not submitted yet'}</TableCell>
                        <TableCell className="whitespace-nowrap">{r.reviewed_by ? `${r.reviewed_by} · ${fmtDayTime(r.reviewed_at)}` : '—'}</TableCell>
                        <TableCell className="text-right"><Button size="xs" variant="ghost" asChild title="View" aria-label={`View ${r.name}`}><Link to={`/onboarding/submissions/${r.id}`}><EyeIcon /></Link></Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="border-t p-3"><Pagination page={data.page} pageCount={data.page_count} onPageChange={(p) => set({ page: String(p) }, true)} /></div>
            </div>
          )}
      </Card>
      {linkOpen && <LinkDialog onClose={() => setLinkOpen(false)} />}
      <Dialog open={delOpen} onOpenChange={(o) => { if (!o && !busy) setDelOpen(false) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {picked.size} submission{picked.size === 1 ? '' : 's'}?</DialogTitle><DialogDescription>This cannot be undone. Employee profiles that were already approved are not changed.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDelOpen(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void del()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
