import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { MultiPick } from './MultiPick'
import { Flow, type Level } from './Templates'

interface Opts {
  employees: { id: number; name: string; emp_id: string }[]
  departments: { id: number; name: string; people: number }[]
  roles: { id: number; name: string }[]
  templates: { id: number; name: string; category: string; category_label: string; steps: Level[] }[]
  existing: { employee_id: number | null; department_id: number | null; role_id: number | null; category: string; template: string }[]
}
type Kind = 'departments' | 'employees' | 'roles'
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Mapping() {
  const [o, setO] = useState<Opts | null>(null)
  const [error, setError] = useState('')
  const [kind, setKind] = useState<Kind>('departments')
  const [target, setTarget] = useState<Record<Kind, Set<number>>>({ departments: new Set(), employees: new Set(), roles: new Set() })
  const [tpls, setTpls] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const load = () => api<Opts>('/api/app/approvals/mapping/').then(setO).catch((e) => setError(msg(e)))
  useEffect(() => { void load() }, [])

  const items = useMemo(() => {
    if (!o) return []
    if (kind === 'departments') return o.departments.map((d) => ({ id: d.id, label: d.name, sub: `${d.people} people` }))
    if (kind === 'employees') return o.employees.map((e) => ({ id: e.id, label: e.name, sub: e.emp_id }))
    return o.roles.map((r) => ({ id: r.id, label: r.name }))
  }, [o, kind])
  const byCat = useMemo(() => {
    const m = new Map<string, Opts['templates']>()
    ;(o?.templates ?? []).forEach((t) => m.set(t.category_label, [...(m.get(t.category_label) ?? []), t]))
    return [...m.entries()]
  }, [o])
  const chosen = (o?.templates ?? []).filter((t) => tpls.has(t.id))
  const clash = chosen.length !== new Set(chosen.map((t) => t.category)).size
  const total = target.departments.size + target.employees.size + target.roles.size
  // what is already mapped to the first ticked target, so people see what they will replace
  const current = useMemo(() => {
    const k = kind === 'departments' ? 'department_id' : kind === 'employees' ? 'employee_id' : 'role_id'
    const first = [...target[kind]][0]
    return first === undefined ? [] : (o?.existing ?? []).filter((x) => x[k] === first)
  }, [o, kind, target])

  async function save() {
    setBusy(true)
    try {
      await api('/api/app/approvals/mapping/save/', { method: 'POST', body: { departments: [...target.departments], employees: [...target.employees], roles: [...target.roles], templates: [...tpls] } })
      toast.success('Mapping saved.'); setTarget({ departments: new Set(), employees: new Set(), roles: new Set() }); setTpls(new Set()); void load()
    } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Approval Template Mapping" description="Pick who is covered, pick the templates they follow, then apply. Departments keep their other request types; people and roles start fresh." />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!o && !error && <Skeleton className="h-96 w-full" />}
      {o && (
        <div className="grid gap-4 xl:grid-cols-2">
          <Card className="grid content-start gap-3 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Badge variant="primary">1</Badge> Who is covered</h2>
            <Segmented value={kind} onValueChange={(v) => setKind(v as Kind)} options={[
              { value: 'departments', label: `Departments${target.departments.size ? ` (${target.departments.size})` : ''}` },
              { value: 'employees', label: `People${target.employees.size ? ` (${target.employees.size})` : ''}` },
              { value: 'roles', label: `Roles${target.roles.size ? ` (${target.roles.size})` : ''}` }]} />
            <MultiPick key={kind} items={items} selected={target[kind]} onChange={(s) => setTarget({ ...target, [kind]: s })} placeholder={`Search ${kind}`} max="max-h-96" />
            {current.length > 0 && <p className="text-xs text-muted-foreground">Now on the first one ticked: {current.map((c) => `${c.template}`).join(', ')}.</p>}
          </Card>
          <Card className="grid content-start gap-3 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Badge variant="primary">2</Badge> Templates to apply</h2>
            {byCat.length === 0 && <p className="text-sm text-muted-foreground">No templates yet. Build one in Approval Template Builder first.</p>}
            <div className="grid max-h-[28rem] gap-3 overflow-y-auto">
              {byCat.map(([label, list]) => (
                <div key={label} className="grid gap-1.5"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                  {list.map((t) => (
                    <label key={t.id} className={`grid cursor-pointer gap-1.5 rounded-lg border p-2.5 text-sm hover:bg-muted/40 ${tpls.has(t.id) ? 'border-primary bg-primary-soft/40' : ''}`}>
                      <span className="flex items-center gap-2"><input type="checkbox" className="accent-primary" checked={tpls.has(t.id)} onChange={() => { const n = new Set(tpls); if (!n.delete(t.id)) n.add(t.id); setTpls(n) }} /><b>{t.name}</b></span>
                      <Flow steps={t.steps} />
                    </label>
                  ))}
                </div>
              ))}
            </div>
            {clash && <Alert variant="warning" title="Two templates of the same category are ticked. Keep one per category." />}
          </Card>
        </div>
      )}
      {o && (
        <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-sm">
          <p className="text-sm text-muted-foreground">{total} covered · {tpls.size} template{tpls.size === 1 ? '' : 's'}. Applying replaces what these departments, people or roles use for the same request type.</p>
          <Button disabled={busy || total === 0 || tpls.size === 0 || clash} onClick={() => void save()}>{busy ? 'Applying…' : 'Apply mapping'}</Button>
        </div>
      )}
    </>
  )
}
