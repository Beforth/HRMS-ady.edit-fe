import { AutoStat, BulkBar, StatGrid } from '@/components/shared'
import { Hierarchy, type HierarchyNode } from '@/components/ui/hierarchy'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import ImportDialog from '@/components/ImportDialog'
import { BuildingIcon, GitBranchIcon, UploadIcon, EditIcon, PlusIcon, SearchIcon, TrashIcon, UsersIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { PERM } from '@/nav'
import { useAuth } from '@/auth/AuthProvider'

interface Row { id: number; name: string; description: string; parent: string; reporting_manager: string; performance_manager: string; people: number }
interface TreeRow { id: number; name: string; depth: number; children: number; people: number; reporting_manager: string }
interface List {
  can: { manage: boolean; set_managers: boolean }
  rows: Row[]
  page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
  tree: TreeRow[]; main_units: number; sub_units: number
}
const SORTS = [['recently_added', 'Recently Added'], ['a_z', 'Name A-Z'], ['z_a', 'Name Z-A']]
const dash = <span className="text-muted-foreground">Not set</span>

/** The flat list (parent first, each row with its depth) as the nested tree the Hierarchy component wants. */
function toNodes(rows: TreeRow[]): HierarchyNode[] {
  const top: HierarchyNode[] = [], path: HierarchyNode[] = []
  for (const t of rows) {
    const node: HierarchyNode = {
      id: String(t.id), label: t.name, value: t.people, description: t.reporting_manager || undefined,
      icon: t.depth === 0 ? <BuildingIcon /> : undefined,
      meta: t.reporting_manager ? undefined : <Badge variant="warning" title="Nobody is set as reporting manager yet">No manager</Badge>,
    }
    path.length = t.depth
    const parent = path[t.depth - 1]
    if (parent) (parent.children ??= []).push(node); else top.push(node)
    path[t.depth] = node
  }
  return top
}

function DeleteDialog({ ids, names, onClose }: { ids: number[]; names: string[]; onClose: (changed: boolean) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function go() {
    setBusy(true); setError('')
    try {
      await api(ids.length === 1 ? `/api/app/departments/${ids[0]}/delete/` : '/api/app/departments/bulk-delete/', { method: 'POST', body: ids.length === 1 ? {} : { ids } })
      toast.success(ids.length === 1 ? 'Department deleted.' : `${ids.length} departments deleted.`)
      onClose(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ids.length === 1 ? `Delete ${names[0]}?` : `Delete ${ids.length} departments?`}</DialogTitle>
          <DialogDescription>People in it become unassigned, its sub-departments move to the top level, and any leave approval routes set for it are removed. This cannot be undone.</DialogDescription>
        </DialogHeader>
        {ids.length > 1 && <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-sm">{names.map((n, i) => <li key={i}>{n}</li>)}</ul>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button>
          <Button variant="destructive" disabled={busy} onClick={() => void go()}>{busy ? 'Deleting…' : 'Delete'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Departments() {
  const [sp, setSp] = useSearchParams()
  const { can } = useAuth()
  const [importing, setImporting] = useState(false)
  const [data, setData] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const [picked, setPicked] = useState<Record<number, string>>({})
  const [del, setDel] = useState<{ ids: number[]; names: string[] } | null>(null)
  const latest = useRef(0)
  const view = sp.get('view') === 'tree' ? 'tree' : 'table'
  const [treePick, setTreePick] = useState<string>()       // the department highlighted in the tree
  const query = sp.toString()

  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/departments/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load departments.') })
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
  const nodes = useMemo(() => toNodes(data?.tree ?? []), [data?.tree])
  const pageIds = data?.rows.map((r) => r.id) ?? []
  const allOnPage = pageIds.length > 0 && pageIds.every((i) => i in picked)
  const pickedIds = Object.keys(picked).map(Number)
  const toggleAll = () => setPicked((p) => { const n = { ...p }; if (allOnPage) pageIds.forEach((i) => delete n[i]); else data?.rows.forEach((r) => { n[r.id] = r.name }); return n })
  const toggle = (r: Row) => setPicked((p) => { const n = { ...p }; if (r.id in n) delete n[r.id]; else n[r.id] = r.name; return n })

  return (
    <>
      <PageHeader title="Departments" description={data ? `${data.main_units} main ${data.main_units === 1 ? 'unit' : 'units'} and ${data.sub_units} sub-${data.sub_units === 1 ? 'department' : 'departments'}.` : 'How the company is organised.'}
        actions={can(...PERM.departmentManage) ? <><Button size="sm" variant="outline" onClick={() => setImporting(true)}><UploadIcon /> Import</Button><Button asChild size="sm"><Link to="/departments/new"><PlusIcon /> Add Department</Link></Button></> : undefined} />
      {data && <StatGrid><AutoStat label="Total departments" value={data.tree.length} tip="Every department, main units and sub-departments together." /><AutoStat label="Main units" value={data.main_units} tone="info" icon={<BuildingIcon />} tip="Top-level departments that do not sit under another one." /><AutoStat label="Sub-departments" value={data.sub_units} tone="info" icon={<GitBranchIcon />} tip="Departments that sit under a main unit." /><AutoStat label="Missing a manager" value={data.tree.filter((t) => !t.reporting_manager).length} tip="Departments with no reporting manager set. Leave requests from them need one." /></StatGrid>}
      <Card className={`mb-4 flex flex-wrap items-end gap-3 ${view === 'tree' ? 'p-3' : 'p-4'}`}>
        {view === 'table' && <div className="grid min-w-64 flex-1 gap-1.5">
          <label htmlFor="dep-q" className="text-[13px] font-medium">Search</label>
          <Input id="dep-q" leftIcon={<SearchIcon />} placeholder="Department name…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>}
        {view === 'table' && (
          <div className="grid gap-1.5">
            <span className="text-[13px] font-medium">Sort by</span>
            <Select value={sp.get('sort_by') || 'recently_added'} onValueChange={(v) => set({ sort_by: v === 'recently_added' ? '' : v })}>
              <SelectTrigger aria-label="Sort by" className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>{SORTS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}
        <Segmented value={view} onValueChange={(v) => set({ view: v === 'tree' ? 'tree' : '' }, true)} options={[{ value: 'table', label: 'Table' }, { value: 'tree', label: 'Hierarchy' }]} />
      </Card>

      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {manage && view === 'table' && <BulkBar count={pickedIds.length} onClear={() => setPicked({})}>
          <Button size="sm" variant="destructive" onClick={() => setDel({ ids: pickedIds, names: Object.values(picked) })}><TrashIcon /> Delete selected</Button>
      </BulkBar>}
      <Card className="overflow-hidden p-0">
        {loading && !data ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
          : !data ? null
          : view === 'tree' ? (
            nodes.length === 0 ? <div className="p-6"><EmptyState icon={<UsersIcon />} title="No departments yet." /></div> : (
              <div className={`p-4 ${loading ? 'opacity-60' : ''}`}>
                <Hierarchy aria-label="Departments" nodes={nodes} selected={treePick} onSelect={(n) => setTreePick(n.id)} defaultExpanded={2} searchable
                  searchPlaceholder="Search departments" valueLabel="people"
                  actions={manage ? (n) => <Button asChild size="xs" variant="ghost" title="Edit" aria-label={`Edit ${n.label}`}><Link to={`/departments/${n.id}/edit`}><EditIcon /></Link></Button> : undefined} />
              </div>
            )
          ) : data.rows.length === 0 ? <div className="p-6"><EmptyState icon={<UsersIcon />} title="No departments found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    {manage && <TableHead className="w-10"><Checkbox aria-label="Select all on this page" checked={allOnPage} onCheckedChange={toggleAll} /></TableHead>}
                    <TableHead>Department</TableHead><TableHead>Reporting manager</TableHead><TableHead>Performance manager</TableHead><TableHead className="text-right">People</TableHead>{manage && <TableHead className="w-20" />}
                  </TableRow></TableHeader>
                  <TableBody>
                    {data.rows.map((r) => (
                      <TableRow key={r.id}>
                        {manage && <TableCell><Checkbox aria-label={`Select ${r.name}`} checked={r.id in picked} onCheckedChange={() => toggle(r)} /></TableCell>}
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{r.name}</span>{r.parent && <Badge title={`Sub-department of ${r.parent}`}>in {r.parent}</Badge>}</div>
                          {r.description && <div className="line-clamp-1 text-xs text-muted-foreground">{r.description}</div>}
                        </TableCell>
                        <TableCell>{r.reporting_manager || dash}</TableCell><TableCell>{r.performance_manager || dash}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.people}</TableCell>
                        {manage && (
                          <TableCell className="whitespace-nowrap text-right">
                            <Button asChild size="xs" variant="ghost" title="Edit" aria-label={`Edit ${r.name}`}><Link to={`/departments/${r.id}/edit`}><EditIcon /></Link></Button>
                            <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${r.name}`} onClick={() => setDel({ ids: [r.id], names: [r.name] })}><TrashIcon /></Button>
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
      {importing && <ImportDialog kind="departments" onClose={(done) => { setImporting(false); if (done) load() }} />}
    </>
  )
}
