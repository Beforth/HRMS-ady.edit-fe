import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface App { id: number; name: string; url: string; description: string; icon: string; color: string; is_active: boolean }
interface List { rows: App[]; page: number; page_count: number; total: number; caps: { manage: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const STATUS = [{ value: '', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]

export default function IntranetApps() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const nav = useNavigate()
  const [del, setDel] = useState<App | null>(null)
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/intranet-apps/?${query}`).then((r) => { if (id === latest.current) { setD(r); setError('') } }).catch((e) => { if (id === latest.current) setError(msg(e)) }).finally(() => { if (id === latest.current) setLoading(false) })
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
  async function act(id: number, path: string, done: string) {
    setBusy(true)
    try { await api(`/api/app/intranet-apps/${id}/${path}/`, { method: 'POST', body: {} }); toast.success(done); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const rows = d?.rows ?? []
  const manage = d?.caps.manage
  return (
    <>
      <PageHeader title="Intranet Apps" description="Apps listed in the Intranet App launcher." actions={manage ? <Button onClick={() => nav(`/intranet-apps/new`)}><PlusIcon /> Add app</Button> : undefined} />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Name, link or description" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <Segmented value={sp.get('status') ?? ''} onValueChange={(v) => set({ status: v })} options={STATUS} />
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !d ? <div className="grid gap-2 p-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No apps found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto"><Table>
                <TableHeader><TableRow><TableHead>App</TableHead><TableHead>Link</TableHead><TableHead>Status</TableHead>{manage && <TableHead className="w-40" />}</TableRow></TableHeader>
                <TableBody>{rows.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell><div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center overflow-hidden rounded-lg text-sm font-semibold text-white" style={{ background: a.color }}>{a.icon ? <img src={a.icon} alt="" className="size-full object-cover" /> : a.name.slice(0, 1).toUpperCase()}</span>
                      <div><div className="font-medium">{a.name}</div>{a.description && <div className="max-w-xs truncate text-xs text-muted-foreground">{a.description}</div>}</div></div></TableCell>
                    <TableCell><a className="text-primary hover:underline" href={a.url} target="_blank" rel="noreferrer">{a.url}</a></TableCell>
                    <TableCell><Badge variant={a.is_active ? 'success' : 'default'}>{a.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                    {manage && <TableCell className="whitespace-nowrap text-right">
                      <Button size="xs" variant="ghost" disabled={busy} onClick={() => void act(a.id, 'toggle', a.is_active ? 'App deactivated.' : 'App activated.')}>{a.is_active ? 'Turn off' : 'Turn on'}</Button>
                      <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${a.name}`} onClick={() => nav(`/intranet-apps/${a.id}/edit`)}><EditIcon /></Button>
                      <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${a.name}`} onClick={() => setDel(a)}><TrashIcon /></Button></TableCell>}
                  </TableRow>
                ))}</TableBody>
              </Table></div>
              <div className="border-t p-3"><Pagination page={d.page} pageCount={d.page_count} onPageChange={(p) => set({ page: String(p) }, true)} /></div>
            </div>
          )}
      </Card>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>It disappears from the launcher. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => del && void act(del.id, 'delete', 'App deleted.')}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
