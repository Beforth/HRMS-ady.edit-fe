import { AutoStat, StatGrid } from '@/components/shared'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import ImportDialog from '@/components/ImportDialog'
import { EditIcon, GiftIcon, PlusIcon, TrashIcon, UploadIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface Holiday { id: number; name: string; date: string; weekday: string; type: string; type_display: string; description: string; is_active: boolean }
interface Year { id: number; year: number; is_active: boolean }
interface List { year: Year | null; years: Year[]; rows: Holiday[]; types: { value: string; label: string }[]; caps: { manage: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Holidays() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const nav = useNavigate()
  const [importing, setImporting] = useState(false)
  const [del, setDel] = useState<number[] | null>(null)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const yearParam = sp.get('year') ?? ''
  const load = useCallback(() => { api<List>(`/api/app/holidays/?year=${yearParam}`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [yearParam])
  useEffect(load, [load])
  async function remove() {
    if (!del) return
    setBusy(true)
    try {
      if (del.length === 1) await api(`/api/app/holidays/${del[0]}/delete/`, { method: 'POST', body: {} })
      else await api('/api/app/holidays/bulk-delete/', { method: 'POST', body: { ids: del } })
      toast.success('Deleted.'); setDel(null); setPicked(new Set()); load()
    } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const rows = d?.rows ?? []
  const manage = d?.caps.manage
  const today = new Date().toISOString().slice(0, 10)
  const upcoming = rows.filter((r) => r.is_active && r.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const all = rows.length > 0 && rows.every((r) => picked.has(r.id))
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n })
  return (
    <>
      <PageHeader title="Holiday List" description="Company holidays for the chosen year."
        actions={manage && d?.year ? <><Button variant="outline" onClick={() => setImporting(true)}><UploadIcon /> Import</Button><Button onClick={() => nav(`/holidays/new?year=${d?.year?.id ?? ''}`)}><PlusIcon /> Add holiday</Button></> : undefined} />
      {d?.year && <StatGrid><AutoStat label="Total holidays" value={rows.length} icon={<GiftIcon />} tip="Holidays in the year chosen below." /><AutoStat label="Upcoming days" value={upcoming.length} tip="Active holidays from today onwards." /><AutoStat label="Already passed" value={rows.length - upcoming.length} tone="neutral" tip="Holidays before today, and inactive ones." />
        <AutoStat label="Next holiday" value={upcoming[0] ? fmtDate(upcoming[0].date) : '—'} tone="success" hint={upcoming[0]?.name} /></StatGrid>}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {d && d.years.length > 0 && (
          <Select value={String(d.year?.id ?? '')} onValueChange={(v) => { setPicked(new Set()); setSp(v ? { year: v } : {}, { replace: true }) }}>
            <SelectTrigger className="w-40" aria-label="Year"><SelectValue /></SelectTrigger>
            <SelectContent>{d.years.map((y) => <SelectItem key={y.id} value={String(y.id)}>{y.year}{y.is_active ? ' (active)' : ''}</SelectItem>)}</SelectContent>
          </Select>
        )}
        {manage && picked.size > 0 && <Button variant="destructive" size="sm" onClick={() => setDel([...picked])}><TrashIcon /> Delete {picked.size}</Button>}
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : !d.year ? <div className="p-6"><EmptyState title="No holiday year yet." description="Add a year on the Holiday Years page first." /></div>
          : rows.length === 0 ? <div className="p-6"><EmptyState title={`No holidays in ${d.year.year} yet.`} /></div> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  {manage && <TableHead className="w-10"><Checkbox aria-label="Select all" checked={all} onCheckedChange={(v) => setPicked(v === true ? new Set(rows.map((r) => r.id)) : new Set())} /></TableHead>}
                  <TableHead>Date</TableHead><TableHead>Holiday</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead>{manage && <TableHead className="w-24" />}
                </TableRow></TableHeader>
                <TableBody>
                  {rows.map((h) => (
                    <TableRow key={h.id}>
                      {manage && <TableCell><Checkbox aria-label={`Select ${h.name}`} checked={picked.has(h.id)} onCheckedChange={() => toggle(h.id)} /></TableCell>}
                      <TableCell className="whitespace-nowrap">{fmtDate(h.date)}<div className="text-xs text-muted-foreground">{h.weekday}</div></TableCell>
                      <TableCell><div className="font-medium">{h.name}</div>{h.description && <div className="max-w-md truncate text-xs text-muted-foreground">{h.description}</div>}</TableCell>
                      <TableCell>{h.type_display}</TableCell>
                      <TableCell><Badge variant={h.is_active ? 'success' : 'default'}>{h.is_active ? 'Active' : 'Off'}</Badge></TableCell>
                      {manage && <TableCell className="whitespace-nowrap text-right">
                        <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${h.name}`} onClick={() => nav(`/holidays/${h.id}/edit?year=${d?.year?.id ?? ''}`)}><EditIcon /></Button>
                        <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${h.name}`} onClick={() => setDel([h.id])}><TrashIcon /></Button></TableCell>}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
      </Card>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {del?.length} holiday{del?.length === 1 ? '' : 's'}?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      {importing && d?.year && <ImportDialog kind="holidays" extra={{ year_id: String(d.year.id) }} onClose={(done) => { setImporting(false); if (done) load() }} />}
    </>
  )
}
