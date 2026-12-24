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
import { EditIcon, EyeIcon, FileTextIcon, InboxIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'

export interface FormRow { id: number; title: string; description: string; slug: string; is_active: boolean; field_count: number; response_total: number; last_response_at: string | null; can_edit: boolean; can_delete: boolean; can_view_responses: boolean }
interface L { rows: FormRow[]; can_create: boolean }
export const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function FormsList() {
  const nav = useNavigate()
  const [d, setD] = useState<L | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [del, setDel] = useState<FormRow | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<L>('/api/app/forms/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  const rows = useMemo(() => { const s = q.trim().toLowerCase(); return (d?.rows ?? []).filter((f) => !s || `${f.title} ${f.slug} ${f.description}`.toLowerCase().includes(s)) }, [d, q])
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/forms/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Form deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Forms" description="Build a form, share its link, and read the answers here."
        actions={d?.can_create ? <Button onClick={() => nav('/forms/new')}><PlusIcon /> New form</Button> : undefined} />
      <Input aria-label="Search forms" placeholder="Search title or slug" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 max-w-sm" />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <div className="grid gap-3 md:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>}
      {d && rows.length === 0 && <EmptyState title={d.rows.length ? 'No form matches.' : 'No forms yet.'} />}
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((f) => (
          <Card key={f.id} className="grid gap-3 p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary-soft text-primary"><FileTextIcon className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <Link to={`/forms/${f.id}`} className="block truncate text-base font-semibold hover:underline">{f.title}</Link>
                <p className="truncate text-xs text-muted-foreground">/{f.slug} · {f.field_count} field{f.field_count === 1 ? '' : 's'}</p>
              </div>
              <Badge variant={f.is_active ? 'success' : 'default'} dot>{f.is_active ? 'Open' : 'Closed'}</Badge>
            </div>
            {f.description && <p className="line-clamp-2 text-sm text-muted-foreground">{f.description}</p>}
            <div className="flex items-center gap-2 border-t pt-3">
              <span className="flex-1 text-xs text-muted-foreground"><b className="text-foreground">{f.response_total}</b> answer{f.response_total === 1 ? '' : 's'}{f.last_response_at ? ` · last ${fmtDayTime(f.last_response_at)}` : ''}</span>
              <Button size="xs" variant="ghost" title="View" aria-label={`View ${f.title}`} onClick={() => nav(`/forms/${f.id}`)}><EyeIcon /></Button>
              {f.can_view_responses && <Button size="xs" variant="ghost" title="Responses" aria-label={`View responses of ${f.title}`} onClick={() => nav(`/forms/${f.id}/responses`)}><InboxIcon /></Button>}
              {f.can_edit && <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${f.title}`} onClick={() => nav(`/forms/${f.id}/edit`)}><EditIcon /></Button>}
              {f.can_delete && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${f.title}`} onClick={() => setDel(f)}><TrashIcon /></Button>}
            </div>
          </Card>
        ))}
      </div>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.title}”?</DialogTitle><DialogDescription>Its {del?.response_total ?? 0} answer(s) are deleted with it. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
