import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { EditIcon, EyeIcon, GitMergeIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

export interface Wf { id: number; name: string; description: string; is_active: boolean; content_type_id: number | null; content_type_label: string | null; step_count?: number }
export const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function WorkflowList() {
  const nav = useNavigate()
  const [rows, setRows] = useState<Wf[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [del, setDel] = useState<Wf | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ rows: Wf[] }>('/api/app/workflows/').then((r) => { setRows(r.rows); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return (rows ?? []).filter((w) => !s || `${w.name} ${w.description} ${w.content_type_label ?? ''}`.toLowerCase().includes(s)) }, [rows, q])
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/workflows/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Workflow deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Workflows" description="Steps that run by themselves when a record is saved, changed or deleted." actions={<Button onClick={() => nav('/workflows/new')}><PlusIcon /> New workflow</Button>} />
      <Input aria-label="Search workflows" placeholder="Search name or model" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 max-w-sm" />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!rows && !error && <div className="grid gap-3 md:grid-cols-2"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>}
      {rows && shown.length === 0 && <EmptyState title={rows.length ? 'No workflow matches.' : 'No workflows yet.'} />}
      <div className="grid gap-3 md:grid-cols-2">
        {shown.map((w) => (
          <Card key={w.id} className="grid gap-3 p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary-soft text-primary"><GitMergeIcon className="size-5" /></span>
              <div className="min-w-0 flex-1"><Link to={`/workflows/${w.id}`} className="block truncate text-base font-semibold hover:underline">{w.name}</Link>
                <p className="truncate text-xs text-muted-foreground">{w.content_type_label ?? 'Any model'} · {w.step_count} step{w.step_count === 1 ? '' : 's'}</p></div>
              <Badge variant={w.is_active ? 'success' : 'default'} dot>{w.is_active ? 'Active' : 'Off'}</Badge>
            </div>
            {w.description && <p className="line-clamp-2 text-sm text-muted-foreground">{w.description}</p>}
            <div className="flex justify-end gap-1 border-t pt-3">
              <Button size="xs" variant="ghost" title="View" aria-label={`View ${w.name}`} onClick={() => nav(`/workflows/${w.id}`)}><EyeIcon /></Button>
              <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${w.name}`} onClick={() => nav(`/workflows/${w.id}/edit`)}><EditIcon /></Button>
              <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${w.name}`} onClick={() => setDel(w)}><TrashIcon /></Button>
            </div>
          </Card>
        ))}
      </div>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>Its {del?.step_count ?? 0} step(s) are deleted too. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}
