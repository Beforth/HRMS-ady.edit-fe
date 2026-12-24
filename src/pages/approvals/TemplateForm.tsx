import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { PlusCircleIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { FormGate } from '@/components/FormGate'
import { api } from '@/lib/api'
import { MultiPick } from './MultiPick'

interface Opts { categories: { value: string; label: string }[]; reporting: Record<string, { id: number; name: string; dept: string }>; department_groups: { id: number; name: string; depth: number }[][]; employees: { id: number; name: string; email: string; emp_id: string }[] }
interface Step { level: number; approver_ids: number[] }
interface Detail { template: { id: number; name: string; description: string; category: string; levels_needed: number | null; steps: { level: number; approvers: { id: number }[] }[]; department_ids: number[] } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const NONE = '__default__'

export default function TemplateForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const [o, setO] = useState<Opts | null>(null)
  const [f, setF] = useState({ name: '', description: '', category: 'leave', levels_needed: '' })
  const [steps, setSteps] = useState<Step[]>([{ level: 1, approver_ids: [] }])
  const [depts, setDepts] = useState<Set<number>>(new Set())
  const [extra, setExtra] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<number | null>(0)
  const [ready, setReady] = useState(!id)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api<Opts>('/api/app/approvals/templates/options/').then(setO).catch((e) => setLoadError(msg(e)))
    if (id) api<Detail>(`/api/app/approvals/templates/${id}/`).then(({ template: t }) => {
      setF({ name: t.name, description: t.description, category: t.category, levels_needed: t.levels_needed ? String(t.levels_needed) : '' })
      setSteps(t.steps.map((s) => ({ level: s.level, approver_ids: s.approvers.map((a) => a.id) }))); setDepts(new Set(t.department_ids)); setReady(true)
    }).catch((e) => setLoadError(msg(e)))
  }, [id])
  const people = useMemo(() => (o?.employees ?? []).map((e) => ({ id: e.id, label: e.name, sub: e.emp_id || e.email })), [o])
  const byId = useMemo(() => new Map((o?.employees ?? []).map((e) => [e.id, e.name])), [o])
  if (!o || !ready || loadError) return <FormGate loading error={loadError} what="template" />
  const managers = [...depts].map((d) => o.reporting[String(d)]).filter(Boolean)
  const setStep = (i: number, p: Partial<Step>) => setSteps(steps.map((s, j) => (j === i ? { ...s, ...p } : s)))
  const addStep = () => { setSteps([...steps, { level: Math.max(0, ...steps.map((s) => s.level)) + 1, approver_ids: [] }]); setOpen(steps.length) }
  const removeStep = (i: number) => { const n = steps.filter((_, j) => j !== i).map((s, j) => ({ ...s, level: j + 1 })); setSteps(n.length ? n : [{ level: 1, approver_ids: [] }]) }
  async function save() {
    setBusy(true); setError('')
    try {
      await api(id ? `/api/app/approvals/templates/${id}/edit/` : '/api/app/approvals/templates/create/', { method: 'POST', body: { ...f, steps, departments: [...depts], extra_categories: [...extra] } })
      toast.success('Template saved.'); nav('/approvals/templates')
    } catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>{id ? 'Edit approval template' : 'New approval template'}</DialogTitle><DialogDescription>Decide who approves, in what order, and which departments it covers.</DialogDescription></DialogHeader>

        <section className="grid gap-3 sm:grid-cols-3">
          <h2 className="text-sm font-semibold sm:col-span-3"><Badge variant="primary">1</Badge> Basics</h2>
          <Field label="Template name" required htmlFor="tp-name"><Input id="tp-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Senior flow" /></Field>
          <Field label="Category" required htmlFor="tp-cat"><Select value={f.category} onValueChange={(v) => setF({ ...f, category: v })}><SelectTrigger id="tp-cat"><SelectValue /></SelectTrigger><SelectContent>{o.categories.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="How many levels must approve" htmlFor="tp-depth" hint="Default needs every level.">
            <Select value={f.levels_needed || NONE} onValueChange={(v) => setF({ ...f, levels_needed: v === NONE ? '' : v })}><SelectTrigger id="tp-depth"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={NONE}>All levels (default)</SelectItem>{steps.map((_, i) => <SelectItem key={i} value={String(i + 1)}>{i + 1} level{i ? 's' : ''}</SelectItem>)}</SelectContent></Select>
          </Field>
          <div className="sm:col-span-3"><Field label="Description" htmlFor="tp-desc"><Textarea id="tp-desc" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="When is this template used?" /></Field></div>
        </section>

        <section className="grid gap-3 border-t pt-4">
          <h2 className="text-sm font-semibold"><Badge variant="primary">2</Badge> Where it applies <span className="ml-1 text-xs font-normal text-muted-foreground">Optional. You can also do this later from Template Mapping.</span></h2>
          {!id && (
            <div className="flex flex-wrap items-center gap-3 text-sm"><span className="text-muted-foreground">Also create the same template for:</span>
              {o.categories.filter((c) => c.value !== f.category).map((c) => (
                <label key={c.value} className="flex items-center gap-1.5"><Checkbox checked={extra.has(c.value)} onCheckedChange={(v) => { const n = new Set(extra); if (v === true) n.add(c.value); else n.delete(c.value); setExtra(n) }} />{c.label}</label>
              ))}
            </div>
          )}
          <div className="max-h-56 overflow-y-auto rounded-lg border bg-card">
            {o.department_groups.flat().map((r) => (
              <label key={r.id} className="flex cursor-pointer items-center gap-2 border-b px-3 py-1.5 text-sm last:border-0 hover:bg-muted/50" style={{ paddingLeft: 12 + r.depth * 20 }}>
                <Checkbox checked={depts.has(r.id)} onCheckedChange={(v) => { const n = new Set(depts); if (v === true) n.add(r.id); else n.delete(r.id); setDepts(n) }} />
                <span className={r.depth ? '' : 'font-medium'}>{r.depth ? '↳ ' : ''}{r.name}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="grid gap-3 border-t pt-4">
          <div className="flex items-center justify-between"><h2 className="text-sm font-semibold"><Badge variant="primary">3</Badge> Approval steps</h2><Button type="button" size="xs" variant="soft" onClick={addStep}><PlusCircleIcon /> Add level</Button></div>
          {managers.length > 0 && steps[0] && steps[0].approver_ids.length === 0 && (
            <Alert variant="info" title={`Reporting manager of the ticked department${managers.length > 1 ? 's' : ''}: ${managers.map((m) => m.name).join(', ')}`}>
              <Button type="button" size="xs" variant="outline" className="mt-1" onClick={() => setStep(0, { approver_ids: [...new Set(managers.map((m) => m.id))] })}>Use as level 1</Button>
            </Alert>
          )}
          <ol className="grid gap-3">
            {steps.map((s, i) => (
              <li key={i} className="rounded-xl border bg-muted/30 p-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-primary bg-primary-soft text-xs font-bold text-primary">{s.level}</span>
                  <div className="min-w-0 flex-1 text-sm">{s.approver_ids.length === 0 ? <span className="text-muted-foreground">No approver picked yet</span> : (
                    <span className="flex flex-wrap gap-1">{s.approver_ids.map((a) => <span key={a} className="inline-flex items-center gap-1 rounded-full border bg-card py-0.5 pl-2 pr-1 text-xs">{byId.get(a) ?? a}<button type="button" className="grid size-4 place-items-center rounded-full hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove ${byId.get(a)} from level ${s.level}`} onClick={() => setStep(i, { approver_ids: s.approver_ids.filter((x) => x !== a) })}><XIcon className="size-3" /></button></span>)}</span>
                  )}</div>
                  <Button type="button" size="xs" variant="outline" onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Done' : 'Pick people'}</Button>
                  <Button type="button" size="xs" variant="ghost" title="Remove level" aria-label={`Remove level ${s.level}`} onClick={() => removeStep(i)}><TrashIcon /></Button>
                </div>
                {open === i && <div className="mt-3"><p className="mb-2 text-xs text-muted-foreground">Any one person ticked here can approve this level.</p><MultiPick items={people} selected={new Set(s.approver_ids)} onChange={(n) => setStep(i, { approver_ids: [...n] })} placeholder="Search people" max="max-h-48" /></div>}
              </li>
            ))}
          </ol>
        </section>

        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav('/approvals/templates')}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : id ? 'Update template' : 'Save template'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
