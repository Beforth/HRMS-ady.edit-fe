import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { PlusIcon, SearchIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtClock } from '@/lib/format'
import { TimeCheck } from './TimeCheck'
import type { LogForm } from './types'

type Row = Record<string, string>
type Kind = 'indoor' | 'outdoor' | 'assign' | 'expense'

const ME = '__me__'
const OTHER = 'Other'
const emptyIndoor = (): Row => ({ department: '', task_type: '', title: '', description: '', start_time: '', end_time: '', ot_minutes: '', contact_person: '', contact_number: '', mail_id: '', call_for: '', remarks: '', next_follow_up: '' })
const emptyExpense = (today: string, fields: { key: string }[]): Row => ({ expense_date: today, tour_destination: '', description: '', company_name: '', ...Object.fromEntries(fields.map((f) => [f.key, ''])) })
const emptyOutdoor = (today: string): Row => ({ visit_plan: 'Planned', department: '', task_type: '', region: '', company_name: '', contact_person: '', contact_number: '', mail_id: '', reason_for_visit: '', appointment_status: 'Appointment Confirmed', visit_status: 'Completed', visited_date: today, meeting_output: '', next_action_needed: '', next_follow_up: '', mail_status: '', remarks: '' })

/** Same "required" fields as the classic form. The server checks again; this only saves a round trip. */
const REQUIRED: Record<'indoor' | 'outdoor' | 'expense', [string, string][]> = {
  expense: [['expense_date', 'Date']],
  indoor: [['department', 'Department'], ['task_type', 'Task Type'], ['title', 'Title'], ['start_time', 'From Time'], ['end_time', 'To Time']],
  outdoor: [['visit_plan', 'Visit Plan'], ['department', 'Department'], ['task_type', 'Task Type'], ['company_name', 'Company Name'], ['reason_for_visit', 'Reason for Visit']],
}

function Pick({ id, label, value, onChange, options, required, placeholder = 'Select…' }: { id: string; label: string; value: string; onChange: (v: string) => void; options: string[]; required?: boolean; placeholder?: string }) {
  return (
    <Field label={label} htmlFor={id} required={required}>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger id={id}><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
  )
}

function Txt({ id, label, row, name, set, type = 'text', required, placeholder, area }: { id: string; label: string; row: Row; name: string; set: (n: string, v: string) => void; type?: string; required?: boolean; placeholder?: string; area?: boolean }) {
  return (
    <Field label={label} htmlFor={id} required={required}>
      {area
        ? <Textarea id={id} rows={2} value={row[name]} placeholder={placeholder} onChange={(e) => set(name, e.target.value)} />
        : <Input id={id} type={type} value={row[name]} placeholder={placeholder} onChange={(e) => set(name, e.target.value)} />}
    </Field>
  )
}

function IndoorRow({ n, row, set, form }: { n: number; row: Row; set: (k: string, v: string) => void; form: LogForm }) {
  const id = (k: string) => `i${n}-${k}`
  const types = form.indoor.task_types[row.department] ?? []
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Pick id={id('dept')} label="Department" required value={row.department} options={form.indoor.departments}
          onChange={(v) => { set('department', v); set('task_type', v === OTHER ? 'Free Field' : '') }} />
        {row.department === OTHER
          ? <Txt id={id('tt')} label="Task Type" required row={row} name="task_type" set={set} placeholder="Type the task type" />
          : <Pick id={id('tt')} label="Task Type" required value={row.task_type} options={types} onChange={(v) => set('task_type', v)} placeholder={row.department ? 'Select…' : 'Choose a department first'} />}
      </div>
      <Txt id={id('title')} label="Title" required row={row} name="title" set={set} placeholder="e.g. Prepared quotation for ABC Pharma" />
      <Txt id={id('desc')} label="Description" area row={row} name="description" set={set} placeholder="What was done, key outcomes, notes…" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Txt id={id('st')} label="From Time" required type="time" row={row} name="start_time" set={set} />
        <Txt id={id('et')} label="To Time" required type="time" row={row} name="end_time" set={set} />
        <Txt id={id('ot')} label="OT taken (minutes)" type="number" row={row} name="ot_minutes" set={set} placeholder="0" />
      </div>
      <TimeCheck start={row.start_time} end={row.end_time} />
      <div className="grid gap-4 rounded-lg border border-dashed p-4">
        <div className="text-[13px] font-semibold">Calling details <span className="font-normal text-muted-foreground">(optional)</span></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Txt id={id('cp')} label="Contact Person" row={row} name="contact_person" set={set} />
          <Txt id={id('cn')} label="Contact Number" row={row} name="contact_number" set={set} />
          <Txt id={id('mail')} label="Email ID" type="email" row={row} name="mail_id" set={set} />
          <Txt id={id('cf')} label="Call For / Purpose" row={row} name="call_for" set={set} />
          <Txt id={id('nf')} label="Next Follow-up" type="date" row={row} name="next_follow_up" set={set} />
        </div>
        <Txt id={id('rm')} label="Remarks / Discussion Details" area row={row} name="remarks" set={set} />
      </div>
    </div>
  )
}

function OutdoorRow({ n, row, set, form }: { n: number; row: Row; set: (k: string, v: string) => void; form: LogForm }) {
  const id = (k: string) => `o${n}-${k}`
  const o = form.outdoor
  const types = o.task_types[row.department] ?? []
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Pick id={id('vp')} label="Visit Plan" required value={row.visit_plan} options={o.visit_plan} onChange={(v) => set('visit_plan', v)} />
        <Txt id={id('reg')} label="Region / Location" row={row} name="region" set={set} placeholder="e.g. Vadodara, Gujarat" />
        <Pick id={id('dept')} label="Department" required value={row.department} options={o.departments} onChange={(v) => { set('department', v); set('task_type', '') }} />
        {row.department === OTHER
          ? <Txt id={id('tt')} label="Task Type" required row={row} name="task_type" set={set} placeholder="Type the task type" />
          : <Pick id={id('tt')} label="Task Type" required value={row.task_type} options={types} onChange={(v) => set('task_type', v)} placeholder={row.department ? 'Select…' : 'Choose a department first'} />}
        <Txt id={id('co')} label="Company Name" required row={row} name="company_name" set={set} placeholder="e.g. ABC Pharma Ltd" />
        <Pick id={id('rv')} label="Reason for Visit" required value={row.reason_for_visit} options={o.reason_for_visit} onChange={(v) => set('reason_for_visit', v)} />
        <Txt id={id('cp')} label="Contact Person" row={row} name="contact_person" set={set} />
        <Txt id={id('cn')} label="Contact Number" row={row} name="contact_number" set={set} />
        <Txt id={id('mail')} label="Email ID" type="email" row={row} name="mail_id" set={set} />
        <Pick id={id('as')} label="Appointment Status" value={row.appointment_status} options={o.appointment_status} onChange={(v) => set('appointment_status', v)} />
        <Pick id={id('vs')} label="Visit Status" value={row.visit_status} options={o.visit_status} onChange={(v) => set('visit_status', v)} />
        <Txt id={id('vd')} label="Visited Date" type="date" row={row} name="visited_date" set={set} />
      </div>
      <Txt id={id('mo')} label="Meeting Output" area row={row} name="meeting_output" set={set} placeholder="Summary of the meeting and discussion points…" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Txt id={id('na')} label="Next Action Needed" row={row} name="next_action_needed" set={set} />
        <Txt id={id('nf')} label="Next Follow-up" type="date" row={row} name="next_follow_up" set={set} />
        <Txt id={id('ms')} label="Mail Status" row={row} name="mail_status" set={set} placeholder="Sent / Pending / Not Required" />
        <Txt id={id('rm')} label="Remarks" row={row} name="remarks" set={set} />
      </div>
    </div>
  )
}

const num = (s: string) => { const n = parseFloat(s); return Number.isFinite(n) && n > 0 ? n : 0 }

function ExpenseRowForm({ n, row, set, form }: { n: number; row: Row; set: (k: string, v: string) => void; form: LogForm }) {
  const id = (k: string) => `x${n}-${k}`
  const total = form.expense.amount_fields.reduce((s, f) => s + num(row[f.key] ?? ''), 0)
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Txt id={id('date')} label="Date" required type="date" row={row} name="expense_date" set={set} />
        <Txt id={id('tour')} label="Tour Destination" row={row} name="tour_destination" set={set} placeholder="e.g. Pune - Mumbai - Nashik" />
        <Txt id={id('desc')} label="Description / Location of Work" row={row} name="description" set={set} placeholder="e.g. Client site visit, Nashik" />
        <Txt id={id('co')} label="Company Name" row={row} name="company_name" set={set} placeholder="Client / company name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {form.expense.amount_fields.map((f) => (
          <Field key={f.key} label={f.label} htmlFor={id(f.key)}>
            <Input id={id(f.key)} type="number" min="0" step="0.01" placeholder="0" value={row[f.key]} onChange={(e) => set(f.key, e.target.value)} />
          </Field>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-lg bg-accent px-4 py-2 text-sm"><span>Total for the day</span><b className="tabular-nums">₹ {total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></div>
    </div>
  )
}

function Assign({ form }: { form: LogForm }) {
  const [ids, setIds] = useState<Set<number>>(new Set())
  const [q, setQ] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [dueTime, setDueTime] = useState('18:00')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const shown = form.employees.filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase()))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!ids.size) return setError('Choose at least one employee.')
    if (!title.trim()) return setError('Task title is required.')
    if (!dueDate) return setError('Choose the date it must be completed by.')
    setSaving(true); setError('')
    try {
      const r = await api<{ message: string }>('/api/app/dsr/log/', { method: 'POST', body: { kind: 'assign', employee_ids: [...ids], title: title.trim(), description, due_date: dueDate, due_time: dueTime } })
      toast.success(r.message)
      setIds(new Set()); setTitle(''); setDescription(''); setDueDate('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not assign the task.')
    } finally { setSaving(false) }
  }

  return (
    <form className="grid gap-4" onSubmit={submit} noValidate>
      {error && <Alert variant="danger" title={error} />}
      <Field label="Assign to" required hint={ids.size ? `${ids.size} selected` : undefined}>
        <Input leftIcon={<SearchIcon />} placeholder="Search employees…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search employees" />
        <div className="mt-2 grid max-h-52 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
          {shown.map((e) => (
            <label key={e.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-accent">
              <Checkbox checked={ids.has(e.id)} onCheckedChange={() => setIds((s) => { const n = new Set(s); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n })} />
              {e.name}
            </label>
          ))}
          {!shown.length && <p className="p-2 text-sm text-muted-foreground">No one matches.</p>}
        </div>
      </Field>
      <Field label="Task Title" htmlFor="a-title" required><Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="Description" htmlFor="a-desc"><Textarea id="a-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Complete By" htmlFor="a-date" required><Input id="a-date" type="date" min={form.today} value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></Field>
        <Field label="Time" htmlFor="a-time"><Input id="a-time" type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} /></Field>
      </div>
      <div className="flex justify-end"><Button type="submit" loading={saving}>Assign Task</Button></div>
    </form>
  )
}

const fresh = (k: Kind, f: LogForm): Row[] =>
  k === 'outdoor' ? [emptyOutdoor(f.today)] : k === 'expense' ? [emptyExpense(f.today, f.expense.amount_fields)] : [emptyIndoor()]

export default function LogDsr() {
  const [form, setForm] = useState<LogForm | null>(null)
  const [loadError, setLoadError] = useState('')
  const [kind, setKind] = useState<Kind>('indoor')
  const [qs] = useSearchParams()
  const [date, setDate] = useState('')
  const [who, setWho] = useState(ME)
  const [rows, setRows] = useState<Row[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api<LogForm>('/api/app/dsr/log-form/')
      .then((r) => {
        setForm(r); setDate(r.today)
        const want = qs.get('dsr_type') as Kind | null // from the top-bar "+" menu
        const first: Kind = want && r.access[want] ? want : r.access.indoor ? 'indoor' : r.access.outdoor ? 'outdoor' : r.access.expense ? 'expense' : 'assign'
        setKind(first); setRows(fresh(first, r))
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Could not open the form.'))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const switchTo = (k: string) => { if (!form) return; setKind(k as Kind); setRows(fresh(k as Kind, form)); setError('') }
  const set = (i: number, k: string, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const noun = kind === 'outdoor' ? 'Visit' : kind === 'expense' ? 'Day' : 'Task'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form || kind === 'assign') return
    for (const [i, r] of rows.entries()) {
      const miss = REQUIRED[kind].find(([k]) => !r[k]?.trim())
      if (miss) return setError(`${noun} ${i + 1}: ${miss[1]} is required.`)
    }
    setSaving(true); setError('')
    try {
      const body: Record<string, unknown> = kind === 'expense' ? { kind, rows } : { kind, date, rows }
      if (who !== ME && kind !== 'expense') body.employee_id = who
      const r = await api<{ message: string }>('/api/app/dsr/log/', { method: 'POST', body })
      toast.success(r.message)
      setRows(fresh(kind, form))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit.')
    } finally { setSaving(false) }
  }

  const history = <Button asChild variant="outline" size="sm"><Link to="/dsr/history">View DSR History</Link></Button>
  if (loadError) return <><PageHeader title="Log DSR" actions={history} /><Alert variant="danger" title={loadError} /></>
  if (!form) return <div className="grid gap-3"><Skeleton className="h-8 w-64" /><Skeleton className="h-96 w-full" /></div>

  const tabs = [
    form.access.indoor && { value: 'indoor', label: 'Indoor' },
    form.access.outdoor && { value: 'outdoor', label: 'Outdoor' },
    form.access.expense && { value: 'expense', label: 'Expense' },
    form.access.assign && { value: 'assign', label: 'Assign Task' },
  ].filter(Boolean) as { value: string; label: string }[]

  return (
    <>
      <PageHeader title="Log DSR" description={`Entries can be submitted between ${fmtClock(form.window.start)} and ${fmtClock(form.window.end)}.`} actions={history} />
      {tabs.length > 1 && <div className="mb-3 overflow-x-auto"><Segmented value={kind} onValueChange={switchTo} options={tabs} /></div>}
      <Card className="p-5">
        {kind === 'assign' ? <Assign form={form} /> : (
          <form className="grid gap-5" onSubmit={submit} noValidate>
            {error && <Alert variant="danger" title={error} />}
            {kind !== 'expense' && <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" htmlFor="dsr-date" required><Input id="dsr-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              {form.access.assign && form.me && (
                <Field label="Employee" htmlFor="dsr-who" hint="Log on behalf of another employee.">
                  <Select value={who} onValueChange={setWho}>
                    <SelectTrigger id="dsr-who"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ME}>{form.me.name} (Me)</SelectItem>
                      {form.employees.filter((x) => x.id !== form.me!.id).map((x) => <SelectItem key={x.id} value={String(x.id)}>{x.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </div>}
            {rows.map((r, i) => (
              <div key={i} className="grid gap-4 rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{noun} {i + 1}</h3>
                  {rows.length > 1 && <Button type="button" size="xs" variant="ghost" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}><TrashIcon /> Remove</Button>}
                </div>
                {kind === 'indoor' ? <IndoorRow n={i} row={r} set={(k, v) => set(i, k, v)} form={form} /> : kind === 'expense' ? <ExpenseRowForm n={i} row={r} set={(k, v) => set(i, k, v)} form={form} /> : <OutdoorRow n={i} row={r} set={(k, v) => set(i, k, v)} form={form} />}
              </div>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button type="button" variant="outline" onClick={() => setRows((rs) => [...rs, fresh(kind, form)[0]])}><PlusIcon /> Add another {noun.toLowerCase()}</Button>
              <Button type="submit" loading={saving}>Submit {rows.length > 1 ? `${rows.length} ${noun}s` : kind === 'expense' ? 'Expense' : 'DSR'}</Button>
            </div>
          </form>
        )}
      </Card>
    </>
  )
}
