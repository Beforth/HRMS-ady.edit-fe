import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { ArrowDownIcon, ArrowUpIcon, PlusCircleIcon, TrashIcon } from '@/components/ui/icons'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { FormGate } from '@/components/FormGate'
import { api } from '@/lib/api'
import { msg } from './FormsList'

const TYPES: [string, string][] = [['text', 'Short text'], ['textarea', 'Long text'], ['email', 'Email'], ['number', 'Number'], ['date', 'Date'], ['select', 'Dropdown'], ['radio', 'Multiple choice (one answer)'], ['checkbox', 'Checkbox'], ['file', 'File upload']]
const HAS_OPTIONS = ['select', 'radio']
const HAS_PLACEHOLDER = ['text', 'textarea', 'email', 'number']
interface Fld { key: number; id?: string; label: string; type: string; required: boolean; placeholder: string; options: string }
interface Detail { form: { title: string; description: string; slug: string; is_active: boolean; schema: { id: string; label: string; type: string; required?: boolean; placeholder?: string; options?: string[] }[] } }
let seq = 0
const blank = (): Fld => ({ key: ++seq, label: '', type: 'text', required: false, placeholder: '', options: '' })

export default function FormEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const [f, setF] = useState({ title: '', description: '', slug: '', is_active: true })
  const [fields, setFields] = useState<Fld[]>([blank()])
  const [ready, setReady] = useState(!id)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!id) return
    api<Detail>(`/api/app/forms/${id}/`).then(({ form }) => {
      setF({ title: form.title, description: form.description, slug: form.slug, is_active: form.is_active })
      setFields(form.schema.map((x) => ({ key: ++seq, id: x.id, label: x.label, type: x.type, required: !!x.required, placeholder: x.placeholder ?? '', options: (x.options ?? []).join('\n') })))
      setReady(true)
    }).catch((e) => setLoadError(msg(e)))
  }, [id])
  if (!ready || loadError) return <FormGate loading error={loadError} what="form" />
  const set = (k: number, p: Partial<Fld>) => setFields(fields.map((x) => (x.key === k ? { ...x, ...p } : x)))
  const move = (i: number, by: number) => { const n = [...fields]; const [x] = n.splice(i, 1); n.splice(i + by, 0, x); setFields(n) }
  async function save() {
    setBusy(true); setError('')
    const schema = fields.filter((x) => x.label.trim()).map((x) => ({
      id: x.id, label: x.label.trim(), type: x.type, required: x.required,
      ...(x.placeholder.trim() && HAS_PLACEHOLDER.includes(x.type) ? { placeholder: x.placeholder.trim() } : {}),
      ...(HAS_OPTIONS.includes(x.type) ? { options: x.options.split('\n').map((o) => o.trim()).filter(Boolean) } : {}),
    }))
    try {
      const r = await api<{ id?: number }>(id ? `/api/app/forms/${id}/edit/` : '/api/app/forms/create/', { method: 'POST', body: { ...f, schema } })
      toast.success('Form saved.'); nav(`/forms/${id ?? r.id}`)
    } catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>{id ? 'Edit form' : 'New form'}</DialogTitle><DialogDescription>Add the questions people will answer. Fields with no label are left out.</DialogDescription></DialogHeader>
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <Field label="Title" required htmlFor="fm-title"><Input id="fm-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Slug" htmlFor="fm-slug" hint="Used in the form's web address. Blank = made for you."><Input id="fm-slug" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} placeholder="visitor-form" /></Field>
          <div className="sm:col-span-2"><Field label="Description" htmlFor="fm-desc"><Textarea id="fm-desc" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field></div>
          {id && <label className="flex items-center gap-2 text-sm sm:col-span-2"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Open for answers <span className="text-xs text-muted-foreground">(untick to close the form)</span></label>}
        </div>
        <div className="flex items-center justify-between border-t pt-4"><h2 className="text-sm font-semibold">Questions</h2><Button type="button" size="xs" variant="soft" onClick={() => setFields([...fields, blank()])}><PlusCircleIcon /> Add field</Button></div>
        <ol className="grid gap-3">
          {fields.map((x, i) => (
            <li key={x.key} className="grid gap-3 rounded-xl border bg-muted/30 p-3">
              <div className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span>
                <Input aria-label={`Label of field ${i + 1}`} placeholder="Question" value={x.label} onChange={(e) => set(x.key, { label: e.target.value })} className="flex-1" />
                <Button type="button" size="xs" variant="ghost" title="Move up" aria-label={`Move field ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUpIcon /></Button>
                <Button type="button" size="xs" variant="ghost" title="Move down" aria-label={`Move field ${i + 1} down`} disabled={i === fields.length - 1} onClick={() => move(i, 1)}><ArrowDownIcon /></Button>
                <Button type="button" size="xs" variant="ghost" title="Remove field" aria-label={`Remove field ${i + 1}`} disabled={fields.length === 1} onClick={() => setFields(fields.filter((y) => y.key !== x.key))}><TrashIcon /></Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-[14rem_1fr_auto] sm:items-end">
                <Field label="Type" htmlFor={`fm-type-${x.key}`}><Select value={x.type} onValueChange={(v) => set(x.key, { type: v })}><SelectTrigger id={`fm-type-${x.key}`}><SelectValue /></SelectTrigger><SelectContent>{TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></Field>
                {HAS_PLACEHOLDER.includes(x.type) ? <Field label="Hint inside the box" htmlFor={`fm-ph-${x.key}`}><Input id={`fm-ph-${x.key}`} value={x.placeholder} onChange={(e) => set(x.key, { placeholder: e.target.value })} /></Field> : <span />}
                <label className="flex items-center gap-2 pb-2 text-sm"><Checkbox checked={x.required} onCheckedChange={(v) => set(x.key, { required: v === true })} /> Required</label>
              </div>
              {HAS_OPTIONS.includes(x.type) && <Field label="Choices" htmlFor={`fm-opt-${x.key}`} hint="One choice per line."><Textarea id={`fm-opt-${x.key}`} rows={3} value={x.options} onChange={(e) => set(x.key, { options: e.target.value })} placeholder={'Option A\nOption B'} /></Field>}
            </li>
          ))}
        </ol>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav(id ? `/forms/${id}` : '/forms')}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : id ? 'Update form' : 'Save form'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
