import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api, download } from '@/lib/api'

interface Cols { columns: { key: string; label: string }[]; default: string[] }

/** Pick the columns and the file type; the file has the same people as the list behind it (same search, company, status, sort). */
export default function EmployeeExport({ filters, onClose }: { filters: { q: string; company: string; status: string; sort: string }; onClose: () => void }) {
  const [cols, setCols] = useState<Cols | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [format, setFormat] = useState('excel')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api<Cols>('/api/app/employees/export-columns/').then((r) => { setCols(r); setPicked(new Set(r.default)) }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load the columns.'))
  }, [])
  const toggle = (k: string) => setPicked((p) => { const n = new Set(p); if (!n.delete(k)) n.add(k); return n })
  async function go() {
    setBusy(true); setError('')
    const f = new URLSearchParams({ format, query: filters.q, company: filters.company, status: filters.status, sort: filters.sort })
    ;(cols?.columns ?? []).filter((c) => picked.has(c.key)).forEach((c) => f.append('columns', c.key))
    try { await download('/employees/export/', f, format === 'excel' ? 'Employees.xlsx' : 'Employees.csv'); toast.success('Export downloaded.'); onClose() }
    catch (e) { setError(e instanceof Error ? e.message : 'Export failed.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Export employees</DialogTitle><DialogDescription>Uses the search and filters you have on the list now.</DialogDescription></DialogHeader>
        <Segmented value={format} onValueChange={setFormat} options={[{ value: 'excel', label: 'Excel' }, { value: 'csv', label: 'CSV' }]} />
        {!cols && !error && <Skeleton className="h-40 w-full" />}
        {cols && <>
          <div className="flex gap-2 text-sm"><Button size="xs" variant="ghost" onClick={() => setPicked(new Set(cols.columns.map((c) => c.key)))}>Select all</Button><Button size="xs" variant="ghost" onClick={() => setPicked(new Set())}>Clear</Button><span className="ml-auto text-muted-foreground">{picked.size} selected</span></div>
          <div className="grid max-h-72 gap-1 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
            {cols.columns.map((c) => <label key={c.key} className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted/50"><Checkbox checked={picked.has(c.key)} onCheckedChange={() => toggle(c.key)} />{c.label}</label>)}
          </div>
        </>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy || picked.size === 0} onClick={() => void go()}>{busy ? 'Preparing…' : 'Download'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
