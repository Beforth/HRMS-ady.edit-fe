import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Off { id: number; day: string; day_display: string; is_active: boolean }
interface List { rows: Off[]; days: { value: string; label: string }[]; caps: { weekly_offs: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function WeeklyOffs() {
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const nav = useNavigate()
  const [del, setDel] = useState<Off | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<List>('/api/app/holidays/weekly-offs/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/holidays/weekly-offs/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Weekly off deleted.'); setDel(null); load() }
    catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const rows = d?.rows ?? []
  const manage = d?.caps.weekly_offs
  return (
    <>
      <PageHeader title="Weekly Offs" description="Days of the week that are not working days."
        actions={manage && d && rows.length < d.days.length ? <Button onClick={() => nav(`/holidays/weekly-offs/new`)}><PlusIcon /> Add weekly off</Button> : undefined} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No weekly offs set." /></div> : (
            <Table>
              <TableHeader><TableRow><TableHead>Day</TableHead><TableHead>Status</TableHead>{manage && <TableHead className="w-24" />}</TableRow></TableHeader>
              <TableBody>
                {rows.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">{w.day_display}</TableCell>
                    <TableCell><Badge variant={w.is_active ? 'success' : 'default'}>{w.is_active ? 'Active' : 'Off'}</Badge></TableCell>
                    {manage && <TableCell className="whitespace-nowrap text-right">
                      <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${w.day_display}`} onClick={() => nav(`/holidays/weekly-offs/${w.id}/edit`)}><EditIcon /></Button>
                      <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${w.day_display}`} onClick={() => setDel(w)}><TrashIcon /></Button></TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
      </Card>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete weekly off for {del?.day_display}?</DialogTitle><DialogDescription>That day becomes a normal working day.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
