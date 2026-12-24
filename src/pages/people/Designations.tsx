import { AutoStat, BulkBar, StatGrid } from '@/components/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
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
import ImportDialog from '@/components/ImportDialog'
import { BriefcaseIcon, UploadIcon, EditIcon, PlusIcon, SearchIcon, TrashIcon, UsersIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Row { id: number; title: string; description: string; department: string; people: number }
interface List {
  stats: { total: number; in_use: number; unused: number; people: number }
  can: { manage: boolean }
  rows: Row[]
  page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
}
const SORTS = [['recently_added', 'Recently Added'], ['a_z', 'Title A-Z'], ['z_a', 'Title Z-A']]

function DeleteDialog({ ids, names, onClose }: { ids: number[]; names: string[]; onClose: (changed: boolean) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function go() {
    setBusy(true); setError('')
    try {
      await api(ids.length === 1 ? `/api/app/designations/${ids[0]}/delete/` : '/api/app/designations/bulk-delete/', { method: 'POST', body: ids.length === 1 ? {} : { ids } })
      toast.success(ids.length === 1 ? 'Designation deleted.' : `${ids.length} designations deleted.`)
      onClose(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ids.length === 1 ? `Delete ${names[0]}?` : `Delete ${ids.length} designations?`}</DialogTitle>
          <DialogDescription>People who have it keep their record but will have no designation. This cannot be undone.</DialogDescription>
        </DialogHeader>
        {ids.length > 1 && <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-sm">{names.map((n, i) => <li key={i}>{n}</li>)}</ul>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void go()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Designations() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [picked, setPicked] = useState<Record<number, string>>({})
  const nav = useNavigate()
  const [importing, setImporting] = useState(false)
  const [del, setDel] = useState<{ ids: number[]; names: string[] } | null>(null)
  const latest = useRef(0)
  const query = sp.toString()

  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/designations/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load designations.') })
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

  const manage = data?.can.manage ?? false
  const pageIds = data?.rows.map((r) => r.id) ?? []
  const allOnPage = pageIds.length > 0 && pageIds.every((i) => i in picked)
  const pickedIds = Object.keys(picked).map(Number)
  const toggleAll = () => setPicked((p) => { const n = { ...p }; if (allOnPage) pageIds.forEach((i) => delete n[i]); else data?.rows.forEach((r) => { n[r.id] = r.title }); return n })
  const toggle = (r: Row) => setPicked((p) => { const n = { ...p }; if (r.id in n) delete n[r.id]; else n[r.id] = r.title; return n })

  return (
    <>
      <PageHeader title="Designations" description="Job titles that can be given to employees."
        actions={manage ? <><Button size="sm" variant="outline" onClick={() => setImporting(true)}><UploadIcon /> Import</Button><Button size="sm" onClick={() => nav(`/designations/new`)}><PlusIcon /> Add Designation</Button></> : undefined} />
      {data && <StatGrid>
        <AutoStat label="Total designations" value={data.stats.total} icon={<BriefcaseIcon />} tip="Every job title that exists." />
        <AutoStat label="In use" value={data.stats.in_use} tone="success" tip="Titles at least one employee has." />
        <AutoStat label="Unused" value={data.stats.unused} tone="neutral" tip="Titles nobody has. Safe to delete." />
        <AutoStat label="People with a title" value={data.stats.people} tone="info" icon={<UsersIcon />} tip="Employees who have a designation set." />
      </StatGrid>}
      <Card className="mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="grid min-w-64 flex-1 gap-1.5">
          <label htmlFor="des-q" className="text-[13px] font-medium">Search</label>
          <Input id="des-q" leftIcon={<SearchIcon />} placeholder="Designation title…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <span className="text-[13px] font-medium">Sort by</span>
          <Select value={sp.get('sort_by') || 'recently_added'} onValueChange={(v) => set({ sort_by: v === 'recently_added' ? '' : v })}>
            <SelectTrigger aria-label="Sort by" className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>{SORTS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </Card>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {manage && <BulkBar count={pickedIds.length} onClear={() => setPicked({})}>
          <Button size="sm" variant="destructive" onClick={() => setDel({ ids: pickedIds, names: Object.values(picked) })}><TrashIcon /> Delete selected</Button>
      </BulkBar>}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
          : !data ? null : data.rows.length === 0 ? <div className="p-6"><EmptyState icon={<UsersIcon />} title="No designations found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    {manage && <TableHead className="w-10"><Checkbox aria-label="Select all on this page" checked={allOnPage} onCheckedChange={toggleAll} /></TableHead>}
                    <TableHead>Title</TableHead><TableHead>Department</TableHead><TableHead>Description</TableHead><TableHead className="text-right">People</TableHead>{manage && <TableHead className="w-20" />}
                  </TableRow></TableHeader>
                  <TableBody>
                    {data.rows.map((r) => (
                      <TableRow key={r.id}>
                        {manage && <TableCell><Checkbox aria-label={`Select ${r.title}`} checked={r.id in picked} onCheckedChange={() => toggle(r)} /></TableCell>}
                        <TableCell className="font-medium">{r.title}</TableCell>
                        <TableCell>{r.department || <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell className="max-w-72 truncate text-muted-foreground">{r.description || '—'}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.people}</TableCell>
                        {manage && (
                          <TableCell className="whitespace-nowrap text-right">
                            <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${r.title}`} onClick={() => nav(`/designations/${r.id}/edit`)}><EditIcon /></Button>
                            <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${r.title}`} onClick={() => setDel({ ids: [r.id], names: [r.title] })}><TrashIcon /></Button>
                          </TableCell>
                        )}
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
      {del && <DeleteDialog {...del} onClose={(changed) => { setDel(null); if (changed) { setPicked({}); load() } }} />}
      {importing && <ImportDialog kind="designations" onClose={(done) => { setImporting(false); if (done) load() }} />}
    </>
  )
}
