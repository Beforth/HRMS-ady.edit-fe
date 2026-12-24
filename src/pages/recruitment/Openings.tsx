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
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, PlusIcon, SearchIcon, TrashIcon, UsersIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface Row { id: number; title: string; department: string; location: string; employment_type: string; is_active: boolean; is_featured: boolean; posted_on: string; deadline: string; applicants: number }
interface List { rows: Row[]; page: number; page_count: number; total: number; caps: { create: boolean; edit: boolean; delete: boolean; applicants: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Openings() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [del, setDel] = useState<number[] | null>(null)
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/recruitment/openings/?${query}`)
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
  async function remove() {
    if (!del) return
    setBusy(true)
    try {
      if (del.length === 1) await api(`/api/app/recruitment/openings/${del[0]}/delete/`, { method: 'POST', body: {} })
      else await api('/api/app/recruitment/openings/bulk-delete/', { method: 'POST', body: { ids: del } })
      toast.success('Deleted.'); setDel(null); setPicked(new Set()); load()
    } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const rows = data?.rows ?? []
  const caps = data?.caps
  const all = rows.length > 0 && rows.every((r) => picked.has(r.id))
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n })
  return (
    <>
      <PageHeader title="Job Openings" description="Positions you are hiring for."
        actions={caps?.create ? <Button asChild><Link to="/recruitment/openings/new"><PlusIcon /> New opening</Link></Button> : undefined} />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search by title" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {caps?.delete && picked.size > 0 && <Button variant="destructive" size="sm" onClick={() => setDel([...picked])}><TrashIcon /> Delete {picked.size}</Button>}
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !data ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No job openings found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    {caps?.delete && <TableHead className="w-10"><Checkbox aria-label="Select all" checked={all} onCheckedChange={(v) => setPicked(v === true ? new Set(rows.map((r) => r.id)) : new Set())} /></TableHead>}
                    <TableHead>Position</TableHead><TableHead>Location</TableHead><TableHead>Type</TableHead><TableHead>Applicants</TableHead><TableHead>Status</TableHead><TableHead>Posted</TableHead><TableHead className="w-28" />
                  </TableRow></TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        {caps?.delete && <TableCell><Checkbox aria-label={`Select ${r.title}`} checked={picked.has(r.id)} onCheckedChange={() => toggle(r.id)} /></TableCell>}
                        <TableCell><div className="font-medium">{r.title}{r.is_featured && <Badge className="ml-2" variant="info">Featured</Badge>}</div><div className="text-xs text-muted-foreground">{r.department || '—'}</div></TableCell>
                        <TableCell>{r.location}</TableCell><TableCell>{r.employment_type}</TableCell>
                        <TableCell>{caps?.applicants ? <Link className="text-primary hover:underline" to={`/recruitment/applicants?job=${r.id}`}>{r.applicants}</Link> : r.applicants}</TableCell>
                        <TableCell><Badge variant={r.is_active ? 'success' : 'default'}>{r.is_active ? 'Open' : 'Closed'}</Badge>{r.deadline && <div className="mt-0.5 text-xs text-muted-foreground">until {fmtDate(r.deadline)}</div>}</TableCell>
                        <TableCell className="whitespace-nowrap">{fmtDate(r.posted_on)}</TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          {caps?.applicants && <Button size="xs" variant="ghost" asChild title="Applicants" aria-label={`Applicants for ${r.title}`}><Link to={`/recruitment/applicants?job=${r.id}`}><UsersIcon /></Link></Button>}
                          {caps?.edit && <Button size="xs" variant="ghost" asChild title="Edit" aria-label={`Edit ${r.title}`}><Link to={`/recruitment/openings/${r.id}`}><EditIcon /></Link></Button>}
                          {caps?.delete && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${r.title}`} onClick={() => setDel([r.id])}><TrashIcon /></Button>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="border-t p-3"><Pagination page={data.page} pageCount={data.page_count} onPageChange={(p) => set({ page: String(p) }, true)} /></div>
            </div>
          )}
      </Card>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {del?.length} job opening{del?.length === 1 ? '' : 's'}?</DialogTitle><DialogDescription>Their applicants are deleted too. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
