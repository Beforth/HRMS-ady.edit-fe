import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { PlusCircleIcon, TrashIcon } from '@/components/ui/icons'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { FormGate } from '@/components/FormGate'
import { api } from '@/lib/api'
import { msg } from './WorkflowList'
import { NONE, useOpts } from './WorkflowForm'
import type { Step } from './WorkflowDetail'

interface Cond { key: number; field: string; operator: string; value: string }
let seq = 0
/** Conditions compare real values, so "5" must become the number 5 and ["a","b"] a list: try JSON first, else keep the text. */
const parse = (s: string): unknown => { try { return JSON.parse(s) } catch { return s } }
const show = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v ?? ''))

export default function StepForm() {
  const { id, sid } = useParams()
  const nav = useNavigate()
  const { o, error: optError } = useOpts()
  const [f, setF] = useState({ name: '', order: '1', action_type: 'notify', trigger_event: 'post_save', target: NONE, is_active: true })
  const [conds, setConds] = useState<Cond[]>([])
  const [data, setData] = useState('{}')
  const [ready, setReady] = useState(!sid)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api<{ steps: Step[] }>(`/api/app/workflows/${id}/`).then(({ steps }) => {
      if (!sid) { setF((x) => ({ ...x, order: String(steps.length + 1) })); return }
      const s = steps.find((x) => String(x.id) === sid)
      if (!s) { setLoadError('This step was not found.'); return }
      setF({ name: s.name, order: String(s.order), action_type: s.action_type, trigger_event: s.trigger_event, target: s.target_content_type_id ? String(s.target_content_type_id) : NONE, is_active: s.is_active })
      setConds(s.conditions.map((c) => ({ key: ++seq, field: c.field, operator: c.operator || 'eq', value: show(c.value) }))); setData(JSON.stringify(s.action_data, null, 2)); setReady(true)
    }).catch((e) => setLoadError(msg(e)))
  }, [id, sid])
  if (!o || !ready || loadError || optError) return <FormGate loading error={loadError || optError} what="step" />
  const setC = (k: number, p: Partial<Cond>) => setConds(conds.map((c) => (c.key === k ? { ...c, ...p } : c)))
  async function save() {
    setError('')
    let action_data: unknown
    try { action_data = data.trim() ? JSON.parse(data) : {} } catch { setError('Action data is not valid JSON.'); return }
    setBusy(true)
    try {
      await api(sid ? `/api/app/workflows/${id}/steps/${sid}/edit/` : `/api/app/workflows/${id}/steps/add/`, { method: 'POST', body: {
        name: f.name, order: Number(f.order), action_type: f.action_type, trigger_event: f.trigger_event, is_active: f.is_active,
        target_content_type_id: f.target === NONE ? null : Number(f.target), action_data,
        conditions: conds.filter((c) => c.field.trim()).map((c) => ({ field: c.field.trim(), operator: c.operator, value: parse(c.value) })) } })
      toast.success('Step saved.'); nav(`/workflows/${id}`)
    } catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>{sid ? 'Edit step' : 'New step'}</DialogTitle><DialogDescription>A step runs when its trigger happens and every condition is true. Lower order runs first.</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" htmlFor="st-name"><Input id="st-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Optional label" /></Field>
          <Field label="Order" htmlFor="st-order"><Input id="st-order" type="number" min={0} value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} /></Field>
          <Field label="Action" htmlFor="st-action"><Select value={f.action_type} onValueChange={(v) => setF({ ...f, action_type: v })}><SelectTrigger id="st-action"><SelectValue /></SelectTrigger><SelectContent>{o.actions.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="When" htmlFor="st-trig"><Select value={f.trigger_event} onValueChange={(v) => setF({ ...f, trigger_event: v })}><SelectTrigger id="st-trig"><SelectValue /></SelectTrigger><SelectContent>{o.triggers.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent></Select></Field>
          <div className="sm:col-span-2"><Field label="Target model" htmlFor="st-model" hint="Leave on the first choice to use the workflow’s own model.">
            <Select value={f.target} onValueChange={(v) => setF({ ...f, target: v })}><SelectTrigger id="st-model"><SelectValue /></SelectTrigger><SelectContent className="max-h-72"><SelectItem value={NONE}>Same as the workflow</SelectItem>{o.models.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.label}</SelectItem>)}</SelectContent></Select></Field></div>
        </div>
        <section className="grid gap-2 border-t pt-4">
          <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Only run if</h2><Button type="button" size="xs" variant="soft" onClick={() => setConds([...conds, { key: ++seq, field: '', operator: 'eq', value: '' }])}><PlusCircleIcon /> Add condition</Button></div>
          {conds.length === 0 && <p className="text-sm text-muted-foreground">No conditions: it always runs.</p>}
          {conds.map((c, i) => (
            <div key={c.key} className="grid items-end gap-2 sm:grid-cols-[1fr_9rem_1fr_auto]">
              <Field label={i === 0 ? 'Field' : ''} htmlFor={`cf-${c.key}`}><Input id={`cf-${c.key}`} value={c.field} onChange={(e) => setC(c.key, { field: e.target.value })} placeholder="status" /></Field>
              <Field label={i === 0 ? 'Is' : ''} htmlFor={`co-${c.key}`}><Select value={c.operator} onValueChange={(v) => setC(c.key, { operator: v })}><SelectTrigger id={`co-${c.key}`}><SelectValue /></SelectTrigger><SelectContent>{o.operators.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></Field>
              <Field label={i === 0 ? 'Value' : ''} htmlFor={`cv-${c.key}`}><Input id={`cv-${c.key}`} value={c.value} onChange={(e) => setC(c.key, { value: e.target.value })} placeholder={c.operator === 'in' ? '["a","b"]' : 'pending'} /></Field>
              <Button type="button" size="xs" variant="ghost" title="Remove condition" aria-label={`Remove condition ${i + 1}`} className="mb-1.5" onClick={() => setConds(conds.filter((x) => x.key !== c.key))}><TrashIcon /></Button>
            </div>))}
          <p className="text-xs text-muted-foreground">Values are read as JSON when they can be: 5 is a number, ["a","b"] a list, anything else is text. eq, ne, in, contains, gt, gte, lt, lte.</p>
        </section>
        <Field label="Action data (JSON)" htmlFor="st-data" hint={'What the action uses, e.g. {"fields": {"status": "approved"}} for Update.'}><Textarea id="st-data" rows={4} className="font-mono text-xs" value={data} onChange={(e) => setData(e.target.value)} /></Field>
        {sid && <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Active</label>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav(`/workflows/${id}`)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : sid ? 'Update step' : 'Add step'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
