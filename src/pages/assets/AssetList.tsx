import { AutoStat } from '@/components/shared'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { DownloadIcon, EyeIcon, PlusIcon, UploadIcon } from '@/components/ui/icons'
import ImportDialog from '@/components/ImportDialog'
import { api, download } from '@/lib/api'

interface L {
  rows: { id: number; name: string; picture?: string | null; emp_id: string; department: string; designation: string; count: number; types: string[] }[]
  total: number; page: number; pages: number
  stats: { assets: number; employees: number }; by_type: { value: string; label: string; count: number }[]
  can_create: boolean; can_import: boolean; can_export: boolean; export_columns: { key: string; label: string }[]
}
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function AssetList() {
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<L | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const qs = sp.toString()
  const load = useCallback(() => { api<L>(`/api/app/assets/?${qs}`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [qs])
  useEffect(load, [load])
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  const type = sp.get('type') ?? ''
  return (
    <>
      <PageHeader title="Assets" description="Who holds which company asset." actions={
        <span className="flex flex-wrap gap-2">
          {d?.can_import && <Button variant="outline" onClick={() => setImporting(true)}><UploadIcon /> Import</Button>}
          {d?.can_export && <Button variant="outline" onClick={() => setExporting(true)}><DownloadIcon /> Export</Button>}
          {d?.can_create && <Button onClick={() => nav('/assets/new')}><PlusIcon /> Add assets</Button>}
        </span>} />
      {d && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AutoStat label="Assets in use" value={d.stats.assets} />
          <AutoStat label="People holding assets" value={d.stats.employees} />
          <Card className="p-4 sm:col-span-2"><p className="mb-1.5 text-xs uppercase tracking-wide text-muted-foreground">By type (tap to filter)</p>
            <div className="flex flex-wrap gap-1.5">{d.by_type.map((t) => <button key={t.value} onClick={() => set('type', type === t.value ? '' : t.value)}><Badge variant={type === t.value ? 'primary' : 'outline'}>{t.label} · {t.count}</Badge></button>)}</div></Card>
        </div>
      )}
      <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); set('q', q.trim()) }}>
        <Input aria-label="Search people" placeholder="Search name, employee ID or department" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {error && <Alert variant="danger" title={error} />}
      {!d && !error && <Skeleton className="h-64 w-full" />}
      {d && d.rows.length === 0 && <EmptyState title="No one matches." />}
      {d && d.rows.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Person</TableHead><TableHead>Department</TableHead><TableHead>Assets</TableHead><TableHead className="text-right">View</TableHead></TableRow></TableHeader>
            <TableBody>{d.rows.map((r) => (
              <TableRow key={r.id} className="cursor-pointer" onClick={() => nav(`/assets/employee/${r.id}`)}>
                <TableCell><div className="flex items-center gap-3"><Avatar name={r.name} src={r.picture ?? undefined} size="sm" /><div><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.emp_id}</div></div></div></TableCell>
                <TableCell>{r.department || '—'}<div className="text-xs text-muted-foreground">{r.designation}</div></TableCell>
                <TableCell><div className="flex flex-wrap items-center gap-1"><Badge variant="primary">{r.count}</Badge>{r.types.slice(0, 5).map((t, i) => <Badge key={i} variant="outline">{t}</Badge>)}{r.types.length > 5 && <span className="text-xs text-muted-foreground">+{r.types.length - 5}</span>}</div></TableCell>
                <TableCell className="text-right"><Button size="xs" variant="ghost" title="View" aria-label={`View assets of ${r.name}`}><EyeIcon /></Button></TableCell>
              </TableRow>))}
            </TableBody>
          </Table></div>
          <div className="border-t p-3"><Pagination page={d.page} pageCount={d.pages} onPageChange={(p) => set('page', String(p))} /></div>
        </Card>
      )}
      {importing && <ImportDialog kind="assets" onClose={(done) => { setImporting(false); if (done) load() }} />}
      {exporting && d && <ExportDialog columns={d.export_columns} filters={{ query: sp.get('q') ?? '', category: type }} onClose={() => setExporting(false)} />}
    </>
  )
}

function ExportDialog({ columns, filters, onClose }: { columns: { key: string; label: string }[]; filters: { query: string; category: string }; onClose: () => void }) {
  const [picked, setPicked] = useState<Set<string>>(new Set(columns.map((c) => c.key)))
  const [format, setFormat] = useState('excel')
  const [status, setStatus] = useState('all')
  const [busy, setBusy] = useState(false)
  async function go() {
    setBusy(true)
    const f = new URLSearchParams({ format, status: status === 'all' ? '' : status, ...filters })
    columns.filter((c) => picked.has(c.key)).forEach((c) => f.append('columns', c.key))
    try { await download('/assets/export/', f, format === 'excel' ? 'Assets.xlsx' : 'Assets.csv'); toast.success('Export downloaded.'); onClose() } catch (e) { toast.error(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Export assets</DialogTitle><DialogDescription>Uses the search and type you have on the list now. Returned assets can be included.</DialogDescription></DialogHeader>
        <div className="flex flex-wrap gap-3">
          <Segmented value={format} onValueChange={setFormat} options={[{ value: 'excel', label: 'Excel' }, { value: 'csv', label: 'CSV' }]} />
          <Segmented value={status} onValueChange={setStatus} options={[{ value: 'all', label: 'All' }, { value: 'assigned', label: 'In use' }, { value: 'retired', label: 'Returned' }]} />
        </div>
        <div className="grid max-h-64 gap-1 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
          {columns.map((c) => <label key={c.key} className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted/50"><Checkbox checked={picked.has(c.key)} onCheckedChange={() => { const n = new Set(picked); if (!n.delete(c.key)) n.add(c.key); setPicked(n) }} />{c.label}</label>)}
        </div>
        <DialogFooter><Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy || picked.size === 0} onClick={() => void go()}>{busy ? 'Preparing…' : 'Download'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
