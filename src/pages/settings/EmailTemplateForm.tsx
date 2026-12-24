import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { FormGate } from '@/components/FormGate'
import { api } from '@/lib/api'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const BLANK = { name: '', category: 'general', subject: '', body: '', description: '', is_active: true, is_default: false, allow_attachments: false, max_attachments: '5', max_file_size: '10', allowed_file_types: 'pdf, doc, docx, txt, jpg, png' }
type Form = typeof BLANK

export default function EmailTemplateForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const [cats, setCats] = useState<{ value: string; label: string }[] | null>(null)
  const [f, setF] = useState<Form | null>(id ? null : BLANK)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api<{ categories: { value: string; label: string }[] }>('/api/app/email-templates/').then((r) => setCats(r.categories)).catch((e) => setLoadError(msg(e)))
    if (id) api<Form & { max_attachments: number; max_file_size: number }>(`/api/app/email-templates/${id}/`)
      .then((t) => setF({ ...BLANK, ...t, description: t.description ?? '', max_attachments: String(t.max_attachments), max_file_size: String(t.max_file_size) }))
      .catch((e) => setLoadError(msg(e)))
  }, [id])
  if (!f || !cats || loadError) return <FormGate loading error={loadError} what="template" />
  const text = (k: 'name' | 'subject' | 'description' | 'allowed_file_types' | 'max_attachments' | 'max_file_size') => ({ id: `et-${k}`, value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) })
  const tick = (k: 'is_active' | 'is_default' | 'allow_attachments', label: string) => <label className="flex items-center gap-2 text-sm"><Checkbox checked={f[k]} onCheckedChange={(x) => setF({ ...f, [k]: x === true })} /> {label}</label>
  async function save() {
    setBusy(true); setError('')
    try { await api(id ? `/api/app/email-templates/${id}/edit/` : '/api/app/email-templates/create/', { method: 'POST', body: f }); toast.success('Template saved.'); nav('/settings/email-templates') } catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>{id ? 'Edit template' : 'New template'}</DialogTitle><DialogDescription>Use {'{{ recipient_name }}'}, {'{{ company_name }}'}, {'{{ hr_name }}'} in the text. The body can use HTML.</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" required htmlFor="et-name"><Input {...text('name')} /></Field>
          <Field label="Category" htmlFor="et-category">
            <Select value={f.category} onValueChange={(v) => setF({ ...f, category: v })}>
              <SelectTrigger id="et-category"><SelectValue /></SelectTrigger>
              <SelectContent>{cats.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <div className="sm:col-span-2"><Field label="Subject" required htmlFor="et-subject"><Input {...text('subject')} /></Field></div>
          <div className="sm:col-span-2"><Field label="Body" required htmlFor="et-body"><Textarea id="et-body" rows={12} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field></div>
          <div className="sm:col-span-2"><Field label="When to use it" htmlFor="et-description"><Input {...text('description')} /></Field></div>
          <div className="flex flex-wrap gap-4 sm:col-span-2">{tick('is_active', 'Active')}{tick('is_default', 'Default for its category')}{tick('allow_attachments', 'Allow attachments')}</div>
          {f.allow_attachments && <>
            <Field label="Max files" htmlFor="et-max_attachments"><Input type="number" min={0} max={20} {...text('max_attachments')} /></Field>
            <Field label="Max size per file (MB)" htmlFor="et-max_file_size"><Input type="number" min={1} max={50} {...text('max_file_size')} /></Field>
            <div className="sm:col-span-2"><Field label="Allowed file types" htmlFor="et-allowed_file_types"><Input {...text('allowed_file_types')} /></Field></div>
          </>}
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav('/settings/email-templates')}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
