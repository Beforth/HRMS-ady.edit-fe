import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Dialog as PageDialog, DialogContent as PageContent, DialogDescription as PageDesc, DialogFooter as PageFooter, DialogHeader as PageHeaderBox, DialogTitle as PageTitle } from '@/components/page-form'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { EditIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'
import { msg } from './FormsList'

interface Fld { id: string; label: string; type: string; required: boolean; options: string[]; value: string | boolean | number }
interface D { form: { id: number; title: string }; response: { id: number; submitted_at: string; updated_at: string; submitted_by: string }; fields: Fld[]; extra: { label: string; value: string }[]; can_edit: boolean; can_delete: boolean }
const show = (v: Fld['value']) => (typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v) || '—')

function useResponse(popupRid?: number) {
  const params = useParams()
  const id = params.id, rid = popupRid ?? params.rid
  const [d, setD] = useState<D | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<D>(`/api/app/forms/${id}/responses/${rid}/`).then(setD).catch((e) => setError(msg(e))) }, [id, rid])
  return { id, rid, d, error }
}

const Answers = ({ d }: { d: D }) => (
  <dl className="divide-y">
    {[...d.fields.map((f) => ({ label: f.label, value: show(f.value) })), ...d.extra].map((r, i) => (
      <div key={i} className="grid gap-0.5 p-4 sm:grid-cols-[12rem_1fr] sm:gap-4"><dt className="text-sm text-muted-foreground">{r.label}</dt><dd className="whitespace-pre-wrap break-words text-sm font-medium">{r.value}</dd></div>))}
  </dl>
)

/** One answer in a popup over the list, so search, page and scroll stay as they were. */
export function ResponsePopup({ rid, onClose }: { rid: number; onClose: () => void }) {
  const { id, d, error } = useResponse(rid)
  const nav = useNavigate()
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="flex max-h-[88vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>Answer {rid}</DialogTitle>
          <DialogDescription>{d ? `${d.form.title} · ${fmtDayTime(d.response.submitted_at)}${d.response.submitted_by ? ` · by ${d.response.submitted_by}` : ''}` : 'Loading…'}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-1">
          {error && <Alert variant="danger" title={error} className="m-4" />}
          {!d && !error && <Skeleton className="m-4 h-64" />}
          {d && <Answers d={d} />}
        </div>
        <DialogFooter className="border-t px-5 py-3">
          <Button variant="outline" onClick={onClose}>Close</Button>
          {d?.can_edit && <Button onClick={() => nav(`/forms/${id}/responses/${rid}/edit`)}><EditIcon /> Edit</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ResponseView() {
  const { id, rid, d, error } = useResponse()
  const nav = useNavigate()
  const [del, setDel] = useState(false)
  const [busy, setBusy] = useState(false)
  async function remove() {
    setBusy(true)
    try { await api(`/api/app/forms/${id}/responses/${rid}/delete/`, { method: 'POST', body: {} }); toast.success('Answer deleted.'); nav(`/forms/${id}/responses`) } catch (e) { toast.error(msg(e)); setBusy(false) }
  }
  if (error) return <Alert variant="danger" title={error} />
  if (!d) return <Skeleton className="h-64 max-w-2xl" />
  return (
    <>
      <PageHeader title={`Answer ${d.response.id}`} description={`${d.form.title} · ${fmtDayTime(d.response.submitted_at)}${d.response.submitted_by ? ` · by ${d.response.submitted_by}` : ''}`} actions={
        <span className="flex gap-2"><Button variant="outline" onClick={() => nav(`/forms/${id}/responses`)}>Back</Button>
          {d.can_edit && <Button variant="outline" onClick={() => nav(`/forms/${id}/responses/${rid}/edit`)}><EditIcon /> Edit</Button>}
          {d.can_delete && <Button variant="destructive" onClick={() => setDel(true)}><TrashIcon /> Delete</Button>}</span>} />
      <Card><Answers d={d} /></Card>
      <Dialog open={del} onOpenChange={(o) => { if (!o && !busy) setDel(false) }}>
        <DialogContent><DialogHeader><DialogTitle>Delete answer {d.response.id}?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}

export function ResponseEdit() {
  const { id, rid, d, error } = useResponse()
  const nav = useNavigate()
  const [v, setV] = useState<Record<string, string | boolean | number> | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (d) setV(Object.fromEntries(d.fields.map((f) => [f.id, f.value]))) }, [d])
  if (error) return <Alert variant="danger" title={error} />
  if (!d || !v) return <Skeleton className="h-64 max-w-2xl" />
  async function save() {
    setBusy(true); setErr('')
    try { await api(`/api/app/forms/${id}/responses/${rid}/edit/`, { method: 'POST', body: { values: v } }); toast.success('Answer saved.'); nav(`/forms/${id}/responses/${rid}`) } catch (e) { setErr(msg(e)); setBusy(false) }
  }
  const put = (k: string, x: string | boolean) => setV({ ...v, [k]: x })
  return (
    <PageDialog>
      <PageContent>
        <PageHeaderBox><PageTitle>Edit answer {d.response.id}</PageTitle><PageDesc>{d.form.title}</PageDesc></PageHeaderBox>
        {d.fields.map((f) => {
          const k = `rv-${f.id}`
          const val = v[f.id]
          if (f.type === 'checkbox') return <label key={f.id} className="flex items-center gap-2 text-sm"><Checkbox checked={val === true} onCheckedChange={(c) => put(f.id, c === true)} /> {f.label}</label>
          const control = f.type === 'textarea' ? <Textarea id={k} rows={3} value={String(val)} onChange={(e) => put(f.id, e.target.value)} />
            : f.type === 'select' || f.type === 'radio' ? <Select value={String(val) || '__none__'} onValueChange={(x) => put(f.id, x === '__none__' ? '' : x)}><SelectTrigger id={k}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="__none__">—</SelectItem>{f.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>
            : <Input id={k} type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : 'text'} value={String(val)} onChange={(e) => put(f.id, e.target.value)} />
          return <Field key={f.id} label={f.label} required={f.required} htmlFor={k}>{control}</Field>
        })}
        {err && <Alert variant="danger" title={err} />}
        <PageFooter><Button variant="outline" disabled={busy} onClick={() => nav(`/forms/${id}/responses/${rid}`)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save answer'}</Button></PageFooter>
      </PageContent>
    </PageDialog>
  )
}
