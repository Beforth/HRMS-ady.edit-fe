import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { LaptopIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface D { employee: { id: number; name: string; emp_id: string; department: string; designation: string }; rows: { id: number; type_label: string; details: { key: string; value: string }[]; notes: string; assigned_date: string }[]; can_create: boolean; can_delete: boolean }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function EmployeeAssets() {
  const { id } = useParams()
  const nav = useNavigate()
  const [d, setD] = useState<D | null>(null)
  const [error, setError] = useState('')
  const [del, setDel] = useState<D['rows'][number] | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<D>(`/api/app/assets/employee/${id}/`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [id])
  useEffect(load, [load])
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/assets/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Asset removed.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  if (error) return <Alert variant="danger" title={error} />
  if (!d) return <Skeleton className="h-64 w-full" />
  const e = d.employee
  return (
    <>
      <PageHeader title={`${e.name}’s assets`} description={[e.emp_id, e.designation, e.department].filter(Boolean).join(' · ')} actions={
        <span className="flex gap-2"><Button variant="outline" onClick={() => nav('/assets')}>Back</Button>{d.can_create && <Button onClick={() => nav(`/assets/new?employee=${e.id}`)}><PlusIcon /> Add assets</Button>}</span>} />
      {d.rows.length === 0 && <EmptyState title="No assets assigned." />}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {d.rows.map((a) => (
          <Card key={a.id} className="grid content-start gap-3 p-4">
            <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary"><LaptopIcon className="size-4" /></span>
              <div className="min-w-0 flex-1"><p className="font-semibold">{a.type_label}</p><p className="text-xs text-muted-foreground">since {fmtDate(a.assigned_date)}</p></div>
              {d.can_delete && <Button size="xs" variant="ghost" title="Remove" aria-label={`Remove ${a.type_label}`} onClick={() => setDel(a)}><TrashIcon /></Button>}</div>
            {a.details.length > 0 && <dl className="grid gap-1 text-sm">{a.details.map((x, i) => <div key={i} className="flex justify-between gap-3 rounded bg-muted/40 px-2.5 py-1"><dt className="text-muted-foreground">{x.key}</dt><dd className="break-all text-right font-medium">{x.value}</dd></div>)}</dl>}
            {a.notes && <Badge variant="outline">{a.notes}</Badge>}
          </Card>
        ))}
      </div>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Remove {del?.type_label}?</DialogTitle><DialogDescription>This deletes the record for {e.name}. It cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Removing…' : 'Remove'}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}
