import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { ArrowRightIcon, EditIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { msg, type Wf } from './WorkflowList'

export interface Step { id: number; order: number; name: string; action_type: string; trigger_event: string; target_content_type_id: number | null; target_content_type_label: string | null; conditions: { field: string; operator: string; value: unknown }[]; action_data: Record<string, unknown>; is_active: boolean }
const label = (s: string) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())

export default function WorkflowDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [d, setD] = useState<{ workflow: Wf; steps: Step[] } | null>(null)
  const [error, setError] = useState('')
  const [del, setDel] = useState<Step | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ workflow: Wf; steps: Step[] }>(`/api/app/workflows/${id}/`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [id])
  useEffect(load, [load])
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/workflows/${id}/steps/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Step removed.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  if (error) return <Alert variant="danger" title={error} />
  if (!d) return <Skeleton className="h-64 w-full" />
  const w = d.workflow
  return (
    <>
      <PageHeader title={w.name} description={w.description || undefined} actions={
        <span className="flex gap-2"><Button variant="outline" onClick={() => nav('/workflows')}>Back</Button><Button variant="outline" onClick={() => nav(`/workflows/${w.id}/edit`)}><EditIcon /> Edit</Button>
          <Button onClick={() => nav(`/workflows/${w.id}/steps/new`)}><PlusIcon /> Add step</Button></span>} />
      <div className="mb-4 flex flex-wrap gap-2 text-sm"><Badge variant={w.is_active ? 'success' : 'default'} dot>{w.is_active ? 'Active' : 'Off'}</Badge><Badge variant="info">{w.content_type_label ?? 'Any model'}</Badge></div>
      {d.steps.length === 0 && <Card className="p-8 text-center text-sm text-muted-foreground">No steps yet. Add the first one.</Card>}
      <ol className="grid gap-3">
        {d.steps.map((s) => (
          <Card key={s.id} className={`grid gap-3 p-4 ${s.is_active ? '' : 'opacity-60'}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-primary bg-primary-soft text-xs font-bold text-primary">{s.order}</span>
              <div className="min-w-0 flex-1"><p className="font-semibold">{s.name || `${label(s.action_type)} step`}</p>
                <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"><Badge variant="primary">{label(s.action_type)}</Badge><span>when</span><Badge>{label(s.trigger_event)}</Badge>{s.target_content_type_label && <><ArrowRightIcon className="size-3" /><span>{s.target_content_type_label}</span></>}{!s.is_active && <Badge variant="warning">Off</Badge>}</p></div>
              <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit step ${s.order}`} onClick={() => nav(`/workflows/${w.id}/steps/${s.id}/edit`)}><EditIcon /></Button>
              <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete step ${s.order}`} onClick={() => setDel(s)}><TrashIcon /></Button>
            </div>
            {(s.conditions.length > 0 || Object.keys(s.action_data).length > 0) && (
              <div className="grid gap-2 border-t pt-3 text-xs sm:grid-cols-2">
                <div><p className="mb-1 font-medium text-muted-foreground">Only if</p>{s.conditions.length === 0 ? <p>always</p> : <ul className="grid gap-1">{s.conditions.map((c, i) => <li key={i}><code className="rounded bg-muted px-1.5 py-0.5">{c.field} {c.operator} {JSON.stringify(c.value)}</code></li>)}</ul>}</div>
                <div><p className="mb-1 font-medium text-muted-foreground">Action data</p><pre className="overflow-x-auto rounded bg-muted px-2 py-1">{JSON.stringify(s.action_data, null, 1)}</pre></div>
              </div>
            )}
          </Card>
        ))}
      </ol>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Remove step {del?.order}?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Removing…' : 'Remove'}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}
