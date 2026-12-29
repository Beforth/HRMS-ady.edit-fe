import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, EyeIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'
import { msg } from './FormsList'
import { ResponsePopup } from './ResponseView'

interface L { form: { id: number; title: string }; columns: { id: string; label: string }[]; rows: { id: number; submitted_at: string; cells: (string | number)[] }[]; total: number; page: number; pages: number; can_edit: boolean; can_delete: boolean }

export default function FormResponses() {
  const { id } = useParams()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<L | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [del, setDel] = useState<number | null>(null)
  const [view, setView] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const qs = sp.toString()
  const load = useCallback(() => { api<L>(`/api/app/forms/${id}/responses/?${qs}`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [id, qs])
  useEffect(load, [load])
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  async function remove() {
    if (del === null) return
    setBusy(true)
    try { await api(`/api/app/forms/${id}/responses/${del}/delete/`, { method: 'POST', body: {} }); toast.success('Answer deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title={d ? `${d.form.title} — answers` : 'Answers'} description={d ? `${d.total} answer${d.total === 1 ? '' : 's'}` : undefined} actions={<Button variant="outline" onClick={() => nav(`/forms/${id}`)}>Back to form</Button>} />
      <form className="mb-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); set('q', q.trim()) }}>
        <Input aria-label="Search answers" placeholder="Search text or answer number" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <label className="grid gap-0.5 text-xs text-muted-foreground">From<Input type="date" value={sp.get('from_date') ?? ''} onChange={(e) => set('from_date', e.target.value)} /></label>
        <label className="grid gap-0.5 text-xs text-muted-foreground">To<Input type="date" value={sp.get('to_date') ?? ''} onChange={(e) => set('to_date', e.target.value)} /></label>
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {error && <Alert variant="danger" title={error} />}
      {!d && !error && <Skeleton className="h-64 w-full" />}
      {d && d.rows.length === 0 && <EmptyState title="No answers match." />}
      {d && d.rows.length > 0 && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>#</TableHead><TableHead>When</TableHead>{d.columns.map((c) => <TableHead key={c.id}>{c.label}</TableHead>)}<TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>{d.rows.map((r) => (
              <TableRow key={r.id} className="cursor-pointer" onClick={() => setView(r.id)}>
                <TableCell>{r.id}</TableCell><TableCell className="whitespace-nowrap">{fmtDayTime(r.submitted_at)}</TableCell>
                {r.cells.map((c, i) => <TableCell key={i} className="max-w-56 truncate">{String(c)}</TableCell>)}
                <TableCell className="whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                  <Button size="xs" variant="ghost" title="View" aria-label={`View answer ${r.id}`} onClick={() => setView(r.id)}><EyeIcon /></Button>
                  {d.can_edit && <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit answer ${r.id}`} onClick={() => nav(`/forms/${id}/responses/${r.id}/edit`)}><EditIcon /></Button>}
                  {d.can_delete && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete answer ${r.id}`} onClick={() => setDel(r.id)}><TrashIcon /></Button>}
                </TableCell>
              </TableRow>))}
            </TableBody>
          </Table></div>
          <div className="border-t p-3"><Pagination page={d.page} pageCount={d.pages} onPageChange={(p) => set('page', String(p))} /></div>
        </Card>
      )}
      {view !== null && <ResponsePopup rid={view} onClose={() => setView(null)} />}
      <Dialog open={del !== null} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Delete answer {del}?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}
