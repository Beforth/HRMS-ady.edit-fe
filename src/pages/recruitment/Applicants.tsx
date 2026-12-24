import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EyeIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

export interface ApplicantRow { id: number; name: string; email: string; phone: string; job: string; company: string; position: string; experience: number; status: string; status_display: string; applied_on: string }
export interface AppCaps { create: boolean; manage: boolean; induct: boolean; send_emails: boolean; view_details: boolean }
interface List { rows: ApplicantRow[]; page: number; page_count: number; total: number; caps: AppCaps; statuses: { value: string; label: string }[]; jobs: { id: number; title: string }[] }
export const statusTone = (s: string) => (s === 'hired' || s === 'offered' ? 'success' : s === 'rejected' || s === 'withdrawn' ? 'danger' : s === 'applied' ? 'default' : 'info') as 'success' | 'danger' | 'default' | 'info'
const ALL = '__all__'
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Applicants() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('search') ?? '')
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [del, setDel] = useState(false)
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/recruitment/applicants/?${query}`)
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
    if (search === (sp.get('search') ?? '')) return
    const t = setTimeout(() => set({ search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])
  async function remove() {
    setBusy(true)
    try { const r = await api<{ message: string }>('/api/app/recruitment/applicants/bulk-delete/', { method: 'POST', body: { ids: [...picked] } }); toast.success(r.message); setDel(false); setPicked(new Set()); load() }
    catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const rows = data?.rows ?? []
  const caps = data?.caps
  const all = rows.length > 0 && rows.every((r) => picked.has(r.id))
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n })
  return (
    <>
      <PageHeader title="Applicants" description="People who applied, or were added by HR."
        actions={caps?.create ? <Button asChild><Link to="/recruitment/applicants/new"><PlusIcon /> Add applicant</Link></Button> : undefined} />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Name, email, phone, company" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <Select value={sp.get('status') || ALL} onValueChange={(v) => set({ status: v === ALL ? '' : v })}>
          <SelectTrigger className="w-44" aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All statuses</SelectItem>{(data?.statuses ?? []).map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={sp.get('job') || ALL} onValueChange={(v) => set({ job: v === ALL ? '' : v })}>
          <SelectTrigger className="w-52" aria-label="Job opening"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All openings</SelectItem>{(data?.jobs ?? []).map((j) => <SelectItem key={j.id} value={String(j.id)}>{j.title}</SelectItem>)}</SelectContent>
        </Select>
        <Input className="w-36" type="number" min={0} placeholder="Min. years" aria-label="Minimum experience" value={sp.get('min_experience') ?? ''} onChange={(e) => set({ min_experience: e.target.value })} />
        {caps?.manage && picked.size > 0 && <Button variant="destructive" size="sm" onClick={() => setDel(true)}><TrashIcon /> Delete {picked.size}</Button>}
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !data ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No applicants found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    {caps?.manage && <TableHead className="w-10"><Checkbox aria-label="Select all" checked={all} onCheckedChange={(v) => setPicked(v === true ? new Set(rows.map((r) => r.id)) : new Set())} /></TableHead>}
                    <TableHead>Applicant</TableHead><TableHead>Applied for</TableHead><TableHead>Current role</TableHead><TableHead>Exp.</TableHead><TableHead>Status</TableHead><TableHead>Applied</TableHead><TableHead className="w-12" />
                  </TableRow></TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        {caps?.manage && <TableCell><Checkbox aria-label={`Select ${r.name}`} checked={picked.has(r.id)} onCheckedChange={() => toggle(r.id)} /></TableCell>}
                        <TableCell><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.email}{r.phone ? ` · ${r.phone}` : ''}</div></TableCell>
                        <TableCell>{r.job || '—'}</TableCell>
                        <TableCell>{r.position || r.company ? <><div>{r.position || '—'}</div><div className="text-xs text-muted-foreground">{r.company}</div></> : '—'}</TableCell>
                        <TableCell className="whitespace-nowrap">{r.experience} yrs</TableCell>
                        <TableCell><Badge variant={statusTone(r.status)}>{r.status_display}</Badge></TableCell>
                        <TableCell className="whitespace-nowrap">{fmtDate(r.applied_on)}</TableCell>
                        <TableCell className="text-right">{caps?.view_details && <Button size="xs" variant="ghost" asChild title="View" aria-label={`View ${r.name}`}><Link to={`/recruitment/applicants/${r.id}`}><EyeIcon /></Link></Button>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="border-t p-3"><Pagination page={data.page} pageCount={data.page_count} onPageChange={(p) => set({ page: String(p) }, true)} /></div>
            </div>
          )}
      </Card>
      <Dialog open={del} onOpenChange={(o) => { if (!o && !busy) setDel(false) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {picked.size} applicant{picked.size === 1 ? '' : 's'}?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
