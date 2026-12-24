import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Year { id: number; year: number; is_active: boolean; holidays: number }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function HolidayYears() {
  const [d, setD] = useState<{ rows: Year[]; caps: { years: boolean } } | null>(null)
  const [error, setError] = useState('')
  const nav = useNavigate()
  const [del, setDel] = useState<Year[] | null>(null)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ rows: Year[]; caps: { years: boolean } }>('/api/app/holidays/years/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  async function remove() {
    if (!del) return
    setBusy(true)
    try {
      if (del.length === 1) await api(`/api/app/holidays/years/${del[0].id}/delete/`, { method: 'POST', body: {} })
      else { const r = await api<{ message: string }>('/api/app/holidays/years/bulk-delete/', { method: 'POST', body: { ids: del.map((y) => y.id) } }); toast.info(r.message) }
      setDel(null); setPicked(new Set()); load()
    } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const rows = d?.rows ?? []
  const manage = d?.caps.years
  const deletable = rows.filter((r) => !r.is_active)
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n })
  return (
    <>
      <PageHeader title="Holiday Years" description="Years you keep a holiday calendar for."
        actions={manage ? <Button onClick={() => nav(`/holidays/years/new`)}><PlusIcon /> Add year</Button> : undefined} />
      {manage && picked.size > 0 && <div className="mb-3"><Button variant="destructive" size="sm" onClick={() => setDel(rows.filter((r) => picked.has(r.id)))}><TrashIcon /> Delete {picked.size}</Button></div>}
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No holiday years yet." /></div> : (
            <Table>
              <TableHeader><TableRow>
                {manage && <TableHead className="w-10"><Checkbox aria-label="Select all inactive years" checked={deletable.length > 0 && deletable.every((r) => picked.has(r.id))} onCheckedChange={(v) => setPicked(v === true ? new Set(deletable.map((r) => r.id)) : new Set())} /></TableHead>}
                <TableHead>Year</TableHead><TableHead>Status</TableHead><TableHead>Holidays</TableHead>{manage && <TableHead className="w-24" />}
              </TableRow></TableHeader>
              <TableBody>
                {rows.map((y) => (
                  <TableRow key={y.id}>
                    {manage && <TableCell>{!y.is_active && <Checkbox aria-label={`Select ${y.year}`} checked={picked.has(y.id)} onCheckedChange={() => toggle(y.id)} />}</TableCell>}
                    <TableCell className="font-medium">{y.year}</TableCell>
                    <TableCell><Badge variant={y.is_active ? 'success' : 'default'}>{y.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                    <TableCell>{y.holidays}</TableCell>
                    {manage && <TableCell className="whitespace-nowrap text-right">
                      <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${y.year}`} onClick={() => nav(`/holidays/years/${y.id}/edit`)}><EditIcon /></Button>
                      {!y.is_active && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${y.year}`} onClick={() => setDel([y])}><TrashIcon /></Button>}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
      </Card>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete {del?.length === 1 ? `year ${del[0].year}` : `${del?.length} years`}?</DialogTitle><DialogDescription>All holidays in {del?.length === 1 ? 'it' : 'them'} are deleted too. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
