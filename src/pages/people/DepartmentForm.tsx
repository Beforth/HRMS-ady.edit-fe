import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'

interface Person { id: number; name: string }
interface Form {
  can: { manage: boolean; set_managers: boolean }
  parents: Person[]; managers: Person[]
  department: { id: number; name: string; description: string; parent: string; reporting_manager: number | null; performance_manager: number | null; reporting_manager_name: string; performance_manager_name: string } | null
  sub_departments: { id: number; name: string; people: number; reporting_manager: string; performance_manager: string }[]
  trail: Person[]
  selected_parent: string
}
interface Preview { kind: string; label: string; old: string; new: string; mode: 'same' | 'store' | 'switch'; employees: number; different_boxes: number; empty_boxes: number; templates: string[]; shared_templates: string[]; pending_leaves: number; pending_dsrs: number }
const NONE = '__none__'

function describe(p: Preview): string[] {
  if (p.mode === 'same') return ['Nothing would change.']
  const lines = [`${p.label}: ${p.old || 'not set'} → ${p.new || 'not set'}.`]
  if (p.mode === 'store') {
    lines.push('Only the department is saved. Nobody else is changed.')
    if (p.new && p.empty_boxes) lines.push(`${p.empty_boxes} ${p.empty_boxes === 1 ? 'person has' : 'people have'} an empty box. “Fill empty boxes” can fill them afterwards.`)
    return lines
  }
  lines.push(`${p.employees} ${p.employees === 1 ? 'person' : 'people'} in this department who have ${p.old} in their own box will be switched to ${p.new}.`)
  if (p.different_boxes) lines.push(`${p.different_boxes} ${p.different_boxes === 1 ? 'person has' : 'people have'} someone else in their box and will not be changed.`)
  if (p.templates.length) lines.push(`Level 1 of the approval ${p.templates.length === 1 ? 'template' : 'templates'} ${p.templates.join(', ')} will be switched.`)
  if (p.shared_templates.length) lines.push(`Shared with other departments, so NOT changed: ${p.shared_templates.join(', ')}.`)
  if (p.pending_leaves || p.pending_dsrs) lines.push(`Waiting at Level 1 and moved to ${p.new}: ${p.pending_leaves} leave ${p.pending_leaves === 1 ? 'request' : 'requests'}, ${p.pending_dsrs} DSR${p.pending_dsrs === 1 ? '' : 's'}.`)
  return lines
}

/** One manager row on the edit page: pick, review what would change, then apply. */
export function ManagerRow({ deptId, kind, label, current, currentName, managers, onApplied }: { deptId: number; kind: 'reporting' | 'performance'; label: string; current: number | null; currentName: string; managers: Person[]; onApplied: () => void }) {
  const [pick, setPick] = useState(current ? String(current) : NONE)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => setPick(current ? String(current) : NONE), [current])
  const body = { kind, manager: pick === NONE ? '' : pick }
  const base = `/api/app/departments/${deptId}/managers`
  async function review() {
    setBusy(true); setError('')
    try { setPreview(await api<Preview>(`${base}/preview/`, { method: 'POST', body })) } catch (e) { setError(e instanceof Error ? e.message : 'Could not check.') } finally { setBusy(false) }
  }
  async function apply() {
    setBusy(true)
    try { await api(`${base}/apply/`, { method: 'POST', body }); toast.success(`${label} saved.`); setPreview(null); onApplied() } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); setPreview(null) } finally { setBusy(false) }
  }
  async function fill() {
    setBusy(true)
    try { const r = await api<{ filled: number }>(`${base}/fill-empty/`, { method: 'POST', body: { kind } }); toast.success(r.filled ? `Filled ${r.filled} empty ${r.filled === 1 ? 'box' : 'boxes'}.` : 'No empty boxes to fill.') } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not fill.') } finally { setBusy(false) }
  }
  const changed = (current ? String(current) : NONE) !== pick
  return (
    <div className="grid gap-2">
      <Field label={label} htmlFor={`mgr-${kind}`}>
        <Select value={pick} onValueChange={setPick}>
          <SelectTrigger id={`mgr-${kind}`}><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={NONE}>Not set</SelectItem>{managers.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={!changed || busy} onClick={() => void review()}>Review change</Button>
        {current && <Button type="button" size="sm" variant="outline" disabled={busy} title={`Put ${currentName} into the people of this department whose box is empty`} onClick={() => void fill()}>Fill empty boxes</Button>}
      </div>
      {error && <Alert variant="danger" title={error} />}
      <Dialog open={preview !== null} onOpenChange={(o) => { if (!o && !busy) setPreview(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Change {label.toLowerCase()}?</DialogTitle><DialogDescription>Nothing is saved until you confirm.</DialogDescription></DialogHeader>
          <ul className="grid gap-2 text-sm">{preview && describe(preview).map((l, i) => <li key={i}>{l}</li>)}</ul>
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setPreview(null)}>Cancel</Button>
            <Button disabled={busy || preview?.mode === 'same'} onClick={() => void apply()}>{busy ? 'Saving…' : 'Confirm'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function DepartmentForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const [sp] = useSearchParams()
  const navigate = useNavigate()
  const [form, setForm] = useState<Form | null>(null)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [v, setV] = useState({ name: '', description: '', parent: '', reporting_manager: '', performance_manager: '' })

  const load = () => api<Form>(editing ? `/api/app/departments/${id}/form/` : `/api/app/departments/form/${sp.get('parent') ? `?parent=${sp.get('parent')}` : ''}`)
    .then((r) => {
      setForm(r)
      if (r.department) setV((p) => ({ ...p, name: r.department!.name, description: r.department!.description, parent: r.department!.parent }))
      else setV((p) => ({ ...p, parent: r.selected_parent }))
    }).catch((e) => setLoadError(e.message))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load() }, [id])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!v.name.trim()) { setError('Department name is required.'); return }
    setSaving(true); setError('')
    try {
      await api(editing ? `/api/app/departments/${id}/edit/` : '/api/app/departments/create/', { method: 'POST', body: v })
      toast.success(editing ? 'Department updated.' : 'Department created.')
      navigate('/departments')
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save.') } finally { setSaving(false) }
  }

  if (loadError) return <Alert variant="danger" title={loadError} />
  if (!form) return <div className="grid gap-3"><Skeleton className="h-10 w-64" /><Skeleton className="h-64 w-full" /></div>
  const d = form.department
  const people = (m: Person[]) => m.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)

  return (
    <>
      <PageHeader title={editing ? `Edit ${d?.name}` : 'Add Department'}
        description={form.trail.length ? `Inside ${form.trail.map((t) => t.name).join(' › ')}` : editing ? 'Rename it, move it, or change its managers.' : 'A department can sit inside another one.'}
        actions={<Button asChild variant="outline" size="sm"><Link to="/departments">Back to departments</Link></Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Card className={editing ? "xl:col-span-2" : "xl:col-span-3"}>
          <form onSubmit={save} className="grid gap-4 p-5">
            <Field label="Name" htmlFor="dep-name" required><Input id="dep-name" maxLength={100} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
            <Field label="Description" htmlFor="dep-desc"><Textarea id="dep-desc" rows={3} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
            <Field label="Parent department" htmlFor="dep-parent" hint="Leave empty for a main department.">
              <Select value={v.parent || NONE} onValueChange={(x) => setV({ ...v, parent: x === NONE ? '' : x })}>
                <SelectTrigger id="dep-parent"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value={NONE}>No parent (main department)</SelectItem>{form.parents.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            {!editing && form.can.set_managers && (
              <div className="grid gap-4 sm:grid-cols-2">
                {(['reporting_manager', 'performance_manager'] as const).map((k) => (
                  <Field key={k} label={k === 'reporting_manager' ? 'Reporting manager' : 'Performance manager'} htmlFor={`new-${k}`}>
                    <Select value={v[k] || NONE} onValueChange={(x) => setV({ ...v, [k]: x === NONE ? '' : x })}>
                      <SelectTrigger id={`new-${k}`}><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value={NONE}>Not set</SelectItem>{people(form.managers)}</SelectContent>
                    </Select>
                  </Field>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2"><Button asChild variant="outline"><Link to="/departments">Cancel</Link></Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create department'}</Button></div>
          </form>
        </Card>
        {editing && d && (
          <div className="grid gap-4">
            <Card className="grid gap-4 p-5">
              <h2 className="text-sm font-semibold">Managers</h2>
              {form.can.set_managers ? (
                <>
                  <ManagerRow deptId={d.id} kind="reporting" label="Reporting manager" current={d.reporting_manager} currentName={d.reporting_manager_name} managers={form.managers} onApplied={() => void load()} />
                  <ManagerRow deptId={d.id} kind="performance" label="Performance manager" current={d.performance_manager} currentName={d.performance_manager_name} managers={form.managers} onApplied={() => void load()} />
                </>
              ) : (
                <div className="grid gap-1 text-sm"><div>Reporting manager: <b>{d.reporting_manager_name || 'Not set'}</b></div><div>Performance manager: <b>{d.performance_manager_name || 'Not set'}</b></div></div>
              )}
            </Card>
            <Card className="grid gap-2 p-5">
              <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Sub-departments</h2><Button asChild size="xs" variant="outline"><Link to={`/departments/new?parent=${d.id}`}>Add</Link></Button></div>
              {form.sub_departments.length === 0 ? <p className="text-sm text-muted-foreground">None.</p> : (
                <ul className="grid gap-1.5 text-sm">{form.sub_departments.map((s) => (
                  <li key={s.id} className="flex justify-between gap-3"><Link className="font-medium text-primary hover:underline" to={`/departments/${s.id}/edit`}>{s.name}</Link><span className="text-muted-foreground">{s.people} {s.people === 1 ? 'person' : 'people'}</span></li>
                ))}</ul>
              )}
            </Card>
          </div>
        )}
      </div>
    </>
  )
}
