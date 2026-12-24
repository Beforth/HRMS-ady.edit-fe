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
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'

interface Policy { id: number; title: string; subtitle: string; sort_order: number; is_active: boolean; sections?: number; updated_at: string; updated_by: string; preview?: string; source_text?: string; has_rich_text?: boolean }
interface List { rows: Policy[]; page: number; page_count: number; total: number; caps: { view: boolean; create: boolean; edit: boolean; delete: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Policies() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const nav = useNavigate()
  const [del, setDel] = useState<Policy | null>(null)
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/onboarding/policies/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(msg(e)) })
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
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/onboarding/policies/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Policy deleted.'); setDel(null); load() }
    catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const caps = data?.caps
  const rows = data?.rows ?? []
  return (
    <>
      <PageHeader title="Onboarding Policies" description="Policies new joiners read and accept on the onboarding form."
        actions={caps?.create ? <Button onClick={() => nav(`/onboarding/policies/new`)}><PlusIcon /> New policy</Button> : undefined} />
      <div className="mb-3 relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input className="pl-8" placeholder="Search policies" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !data ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No policies found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow><TableHead className="w-16">Order</TableHead><TableHead>Policy</TableHead><TableHead>Sections</TableHead><TableHead>Status</TableHead><TableHead>Updated</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
                  <TableBody>
                    {rows.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{p.sort_order}</TableCell>
                        <TableCell><div className="font-medium">{p.title}</div><div className="max-w-md truncate text-xs text-muted-foreground">{p.subtitle || p.preview}</div></TableCell>
                        <TableCell className="tabular-nums">{p.sections ?? 0}</TableCell>
                        <TableCell><Badge variant={p.is_active ? 'success' : 'default'}>{p.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                        <TableCell className="whitespace-nowrap"><div>{fmtDayTime(p.updated_at)}</div>{p.updated_by && <div className="text-xs text-muted-foreground">{p.updated_by}</div>}</TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          {caps?.edit && <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${p.title}`} onClick={() => nav(`/onboarding/policies/${p.id}/edit`)}><EditIcon /></Button>}
                          {caps?.delete && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${p.title}`} onClick={() => setDel(p)}><TrashIcon /></Button>}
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
          <DialogHeader><DialogTitle>Delete “{del?.title}”?</DialogTitle><DialogDescription>It disappears from the onboarding form. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
