import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'

interface Opt { id: number; name: string }
interface Ch { value: string; label: string }
interface Options { departments: Opt[]; designations: Opt[]; categories: Opt[]; employment_types: Ch[]; experience_levels: Ch[]; salary_types: Ch[] }
const NONE = '__none__'
const BLANK = {
  title: '', department: '', designation: '', category: '', location: '', remote_work: false, employment_type: 'full_time', experience_level: 'mid',
  min_experience: '0', max_experience: '', min_salary: '', max_salary: '', salary_type: 'monthly', hide_salary: false, skills_required: '', qualifications: '',
  application_deadline: '', is_active: true, is_featured: false, description: '', requirements: '', responsibilities: '', benefits: '',
}
type F = typeof BLANK

function Pick({ id, label, value, opts, onChange, none }: { id: string; label: string; value: string; opts: { v: string; l: string }[]; onChange: (v: string) => void; none?: string }) {
  return (
    <Field label={label} htmlFor={id}>
      <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? '' : v)}>
        <SelectTrigger id={id} aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>{none && <SelectItem value={NONE}>{none}</SelectItem>}{opts.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
  )
}

export default function OpeningForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const [f, setF] = useState<F>(BLANK)
  const [opt, setOpt] = useState<Options | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api<{ job?: Record<string, unknown>; options: Options }>(id ? `/api/app/recruitment/openings/${id}/` : '/api/app/recruitment/openings/form/')
      .then((r) => {
        setOpt(r.options)
        if (r.job) {
          const j = r.job, s = (k: string) => (j[k] === null || j[k] === undefined ? '' : String(j[k]))
          setF({ ...BLANK, ...Object.fromEntries(Object.keys(BLANK).map((k) => [k, typeof BLANK[k as keyof F] === 'boolean' ? !!j[k] : s(k)])) } as F)
        }
      }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
  }, [id])
  const up = <K extends keyof F>(k: K, v: F[K]) => setF((p) => ({ ...p, [k]: v }))
  const txt = (k: keyof F) => ({ value: f[k] as string, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => up(k, e.target.value as never) })
  async function save() {
    setBusy(true); setError('')
    try {
      const r = await api<{ id: number }>(id ? `/api/app/recruitment/openings/${id}/edit/` : '/api/app/recruitment/openings/create/', { method: 'POST', body: f })
      toast.success(id ? 'Job opening updated.' : 'Job opening created.'); nav('/recruitment/openings'); void r
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); setBusy(false) }
  }
  const idOpts = (a: Opt[]) => a.map((o) => ({ v: String(o.id), l: o.name }))
  const chOpts = (a: Ch[]) => a.map((o) => ({ v: o.value, l: o.label }))
  return (
    <>
      <PageHeader title={id ? 'Edit job opening' : 'New job opening'} actions={<Button variant="outline" asChild><Link to="/recruitment/openings">Back to list</Link></Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!opt && !error && <Skeleton className="h-96 w-full" />}
      {opt && (
        <div className="grid gap-4">
          <Card className="grid gap-3 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Job title" required htmlFor="jo-t"><Input id="jo-t" {...txt('title')} /></Field></div>
            <Pick id="jo-d" label="Department" value={f.department} opts={idOpts(opt.departments)} none="Not set" onChange={(v) => up('department', v)} />
            <Pick id="jo-g" label="Designation" value={f.designation} opts={idOpts(opt.designations)} none="Not set" onChange={(v) => up('designation', v)} />
            <Pick id="jo-c" label="Category" value={f.category} opts={idOpts(opt.categories)} none="Not set" onChange={(v) => up('category', v)} />
            <Field label="Location" required htmlFor="jo-l"><Input id="jo-l" {...txt('location')} /></Field>
            <Pick id="jo-e" label="Employment type" value={f.employment_type} opts={chOpts(opt.employment_types)} onChange={(v) => up('employment_type', v)} />
            <Pick id="jo-x" label="Experience level" value={f.experience_level} opts={chOpts(opt.experience_levels)} onChange={(v) => up('experience_level', v)} />
            <Field label="Minimum experience (years)" htmlFor="jo-mn"><Input id="jo-mn" type="number" min={0} {...txt('min_experience')} /></Field>
            <Field label="Maximum experience (years)" htmlFor="jo-mx"><Input id="jo-mx" type="number" min={0} {...txt('max_experience')} /></Field>
            <Field label="Minimum salary" htmlFor="jo-sn"><Input id="jo-sn" type="number" min={0} {...txt('min_salary')} /></Field>
            <Field label="Maximum salary" htmlFor="jo-sx"><Input id="jo-sx" type="number" min={0} {...txt('max_salary')} /></Field>
            <Pick id="jo-st" label="Salary is" value={f.salary_type} opts={chOpts(opt.salary_types)} onChange={(v) => up('salary_type', v)} />
            <Field label="Application deadline" htmlFor="jo-dl"><Input id="jo-dl" type="date" {...txt('application_deadline')} /></Field>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm sm:col-span-2">
              {([['is_active', 'Open for applications'], ['is_featured', 'Featured'], ['remote_work', 'Remote work possible'], ['hide_salary', 'Hide salary']] as const).map(([k, l]) => (
                <label key={k} className="flex items-center gap-2"><Checkbox checked={f[k]} onCheckedChange={(v) => up(k, v === true)} /> {l}</label>
              ))}
            </div>
          </Card>
          <Card className="grid gap-3 p-5">
            <Field label="Description" required htmlFor="jo-ds" hint="Leave a blank line between paragraphs."><Textarea id="jo-ds" rows={6} {...txt('description')} /></Field>
            <Field label="Responsibilities" htmlFor="jo-rs"><Textarea id="jo-rs" rows={4} {...txt('responsibilities')} /></Field>
            <Field label="Requirements" htmlFor="jo-rq"><Textarea id="jo-rq" rows={4} {...txt('requirements')} /></Field>
            <Field label="Benefits" htmlFor="jo-bn"><Textarea id="jo-bn" rows={3} {...txt('benefits')} /></Field>
            <Field label="Skills required" htmlFor="jo-sk" hint="Separate with commas."><Input id="jo-sk" {...txt('skills_required')} /></Field>
            <Field label="Qualifications" htmlFor="jo-ql"><Textarea id="jo-ql" rows={2} {...txt('qualifications')} /></Field>
          </Card>
          <div className="flex justify-end gap-2"><Button variant="outline" asChild><Link to="/recruitment/openings">Cancel</Link></Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></div>
        </div>
      )}
    </>
  )
}
