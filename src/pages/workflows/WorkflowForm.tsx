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
import { msg, type Wf } from './WorkflowList'

export const NONE = '__none__'
export interface Opts { models: { id: number; label: string }[]; actions: { value: string; label: string }[]; triggers: { value: string; label: string }[]; operators: string[] }
export function useOpts() {
  const [o, setO] = useState<Opts | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<Opts>('/api/app/workflows/options/').then(setO).catch((e) => setError(msg(e))) }, [])
  return { o, error }
}

export default function WorkflowForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const { o, error: optError } = useOpts()
  const [f, setF] = useState({ name: '', description: '', is_active: true, content_type_id: NONE })
  const [ready, setReady] = useState(!id)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (id) api<{ workflow: Wf }>(`/api/app/workflows/${id}/`).then(({ workflow: w }) => { setF({ name: w.name, description: w.description, is_active: w.is_active, content_type_id: w.content_type_id ? String(w.content_type_id) : NONE }); setReady(true) }).catch((e) => setLoadError(msg(e)))
  }, [id])
  if (!o || !ready || loadError || optError) return <FormGate loading error={loadError || optError} what="workflow" />
  async function save() {
    setBusy(true); setError('')
    try {
      const r = await api<{ workflow: Wf }>(id ? `/api/app/workflows/${id}/edit/` : '/api/app/workflows/create/', { method: 'POST', body: { ...f, content_type_id: f.content_type_id === NONE ? null : Number(f.content_type_id) } })
      toast.success('Workflow saved.'); nav(`/workflows/${r.workflow.id}`)
    } catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>{id ? 'Edit workflow' : 'New workflow'}</DialogTitle><DialogDescription>{id ? '' : 'Save it first, then add its steps on the next page.'}</DialogDescription></DialogHeader>
        <Field label="Name" required htmlFor="wf-name"><Input id="wf-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Leave approval" /></Field>
        <Field label="Description" htmlFor="wf-desc"><Textarea id="wf-desc" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="Works on" htmlFor="wf-model" hint="The kind of record it follows (e.g. employees.leaverequest). Steps can pick their own.">
          <Select value={f.content_type_id} onValueChange={(v) => setF({ ...f, content_type_id: v })}><SelectTrigger id="wf-model"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-72"><SelectItem value={NONE}>Any (generic)</SelectItem>{o.models.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.label}</SelectItem>)}</SelectContent></Select>
        </Field>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Active <span className="text-xs text-muted-foreground">(only active workflows run)</span></label>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav(id ? `/workflows/${id}` : '/workflows')}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : id ? 'Update workflow' : 'Save workflow'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
