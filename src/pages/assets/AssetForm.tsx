import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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
import { MultiPick } from '@/pages/approvals/MultiPick'

interface Opts { id_types: string[]; types: { value: string; label: string; fields: { key: string; label: string; kind: string }[] }[]; employees: { id: number; name: string; emp_id: string }[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function AssetForm() {
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [o, setO] = useState<Opts | null>(null)
  const [loadError, setLoadError] = useState('')
  const [emp, setEmp] = useState(sp.get('employee') ?? '')
  const [on, setOn] = useState<Set<string>>(new Set())
  const [vals, setVals] = useState<Record<string, Record<string, string>>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<Opts>('/api/app/assets/options/').then(setO).catch((e) => setLoadError(msg(e))) }, [])
  const who = useMemo(() => new Set(emp ? [Number(emp)] : []), [emp])
  if (!o || loadError) return <FormGate loading error={loadError} what="form" />
  const put = (t: string, k: string, v: string) => setVals({ ...vals, [t]: { ...vals[t], [k]: v } })
  async function save() {
    setBusy(true); setError('')
    try {
      await api('/api/app/assets/create/', { method: 'POST', body: { employee_id: emp ? Number(emp) : null, assets: [...on].map((t) => ({ type: t, values: vals[t] ?? {} })) } })
      toast.success('Assets added.'); nav(`/assets/employee/${emp}`)
    } catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>Add assets</DialogTitle><DialogDescription>Pick the person, tick what they received, and fill in the details. One of each type at a time.</DialogDescription></DialogHeader>
        <section className="grid gap-2"><h2 className="text-sm font-semibold">1. Person</h2>
          <MultiPick items={o.employees.map((e) => ({ id: e.id, label: e.name, sub: e.emp_id }))} selected={who} onChange={(s) => setEmp(s.size ? String([...s][0]) : '')} placeholder="Search people" max="max-h-44" single /></section>
        <section className="grid gap-3 border-t pt-4"><h2 className="text-sm font-semibold">2. What they received</h2>
          <div className="grid gap-2 sm:grid-cols-3">{o.types.map((t) => (
            <label key={t.value} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted/40 ${on.has(t.value) ? 'border-primary bg-primary-soft/40' : ''}`}>
              <Checkbox checked={on.has(t.value)} onCheckedChange={(c) => { const n = new Set(on); if (c === true) n.add(t.value); else n.delete(t.value); setOn(n) }} />{t.label}</label>))}</div>
          {o.types.filter((t) => on.has(t.value)).map((t) => (
            <div key={t.value} className="grid gap-3 rounded-xl border bg-muted/30 p-3 sm:grid-cols-2"><h3 className="text-sm font-semibold sm:col-span-2">{t.label}</h3>
              {t.fields.map((f) => {
                const id = `as-${t.value}-${f.key}`
                const v = vals[t.value]?.[f.key] ?? (f.kind === 'idtype' ? 'Serial' : '')
                return (
                  <Field key={f.key} label={f.label} htmlFor={id}>
                    {f.kind === 'idtype' ? <Select value={v} onValueChange={(x) => put(t.value, f.key, x)}><SelectTrigger id={id}><SelectValue /></SelectTrigger><SelectContent>{o.id_types.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select>
                      : f.kind === 'textarea' ? <Textarea id={id} rows={2} value={v} onChange={(e) => put(t.value, f.key, e.target.value)} />
                      : <Input id={id} type={f.kind === 'number' ? 'number' : f.kind === 'date' ? 'date' : 'text'} min={f.kind === 'number' ? 0 : undefined} value={v} onChange={(e) => put(t.value, f.key, e.target.value)} />}
                  </Field>)
              })}
            </div>))}
        </section>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav(emp ? `/assets/employee/${emp}` : '/assets')}>Cancel</Button><Button disabled={busy || !emp || on.size === 0} onClick={() => void save()}>{busy ? 'Saving…' : `Add ${on.size || ''} asset${on.size === 1 ? '' : 's'}`}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
