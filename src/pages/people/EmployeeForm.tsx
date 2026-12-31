import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { FileInput } from '@/components/shared'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { NAME_FIELDS, tidyName } from '@/lib/format'

interface Choice { value: string; label: string }
interface Options {
  companies: { id: number; name: string }[]
  departments: { id: number; name: string; depth: number; parent: string }[]
  designations: { id: number; title: string }[]
  status: Choice[]; salutation: Choice[]; gender: Choice[]; marital_status: Choice[]; blood_group: Choice[]; work_team: Choice[]
  manager_names: string[]
  dept_manager_defaults: Record<string, { rp: string; pm: string }>
}
interface FormData_ { id: number; full_name: string; values: Record<string, string>; profile_picture: string; documents: { id: number; title: string; url: string }[] }
type V = Record<string, string>

const NONE = '__none__'
const EDU: [string, string, boolean][] = [['ssc', 'S. S. C', true], ['hsc', 'H. S. C', true], ['graduation_diploma', 'Graduation / Diploma', true], ['post_graduation', 'Post Graduation', false], ['other_course', 'Other Course', false]]
const EXP: [string, string, boolean][] = [['current_employer', 'Current Employer', true], ['previous_employer_1', 'Previous Employer 1', false], ['previous_employer_2', 'Previous Employer 2', false], ['previous_employer_3', 'Previous Employer 3', false]]
const POLICY: [string, string][] = [['name', 'Name'], ['department', 'Department'], ['dob', 'Date of Birth'], ['mobile', 'Mobile Number'], ['email', 'Email ID'], ['height', 'Height'], ['weight', 'Weight'], ['pan', 'PAN'], ['aadhar', 'Aadhaar'], ['nominee_name', 'Nominee Name'], ['nominee_dob', 'Nominee Date of Birth'], ['nominee_relation', 'Relation with Nominee'], ['nominee_mobile', 'Nominee Mobile Number']]
const TABS = [['personal', 'Personal'], ['contact', 'Contact'], ['employment', 'Employment'], ['emergency', 'Emergency'], ['references', 'References'], ['education', 'Education & Experience'], ['policy', 'Policy'], ['documents', 'Documents']] as const
type Tab = (typeof TABS)[number][0]
const RELAXED = ['inactive', 'on_notice']

/** What the classic form calls "mandatory". Same rules; the server checks them again. */
function missing(v: V): { identity: string[]; details: string[] } {
  const g = (k: string) => (v[k] ?? '').trim()
  const identity = [['first_name', 'First Name'], ['last_name', 'Last Name'], ['email', 'Primary Email']].filter(([k]) => !g(k)).map(([, l]) => l)
  const details: string[] = []
  if (!g('date_of_birth')) details.push('Date of Birth')
  ;[['present_address', 'Present Address'], ['permanent_address', 'Permanent Address'], ['national_id', 'Aadhar card number']].forEach(([k, l]) => { if (!g(k)) details.push(l) })
  if (!g('emergency_contact_name') || !g('emergency_contact_number') || !g('emergency_contact_relation')) details.push('Emergency Contact (Name, Number, Relation)')
  const ref = (n: number) => ['name', 'contact', 'detail', 'address'].every((f) => g(`reference_${n}_${f}`))
  if (!ref(1) && !ref(2)) details.push('At least one Professional Reference')
  const eduBad = EDU.filter(([r, , must]) => must && !['edu_name_', 'edu_univ_', 'edu_year_', 'edu_grade_'].every((p) => g(p + r))).map(([, l]) => l)
  if (eduBad.length) details.push(`Education (${eduBad.join(', ')})`)
  if (!['exp_org_', 'exp_desig_', 'exp_duration_', 'exp_salary_'].every((p) => g(p + 'current_employer'))) details.push('Experience (Current Employer)')
  const pol = POLICY.filter(([k]) => !g('policy_' + k)).map(([, l]) => l)
  if (pol.length) details.push(`Policy details (${pol.join(', ')})`)
  return { identity, details }
}

// Outside the page component on purpose: made inside it, every keystroke would build a new input and drop the focus.
const FormCtx = createContext<{ g: (k: string) => string; set: (k: string, val: string) => void }>({ g: () => '', set: () => {} })
function Pick({ k, label, options, required }: { k: string; label: string; options: Choice[]; required?: boolean }) {
  const { g, set } = useContext(FormCtx)
  return (
    <Field label={label} htmlFor={k} required={required}>
      <Select value={g(k) || NONE} onValueChange={(x) => set(k, x === NONE ? '' : x)}>
        <SelectTrigger id={k}><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={NONE}>—</SelectItem>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
      </Select>
    </Field>
  )
}
function Txt({ k, label, type = 'text', required, area }: { k: string; label: string; type?: string; required?: boolean; area?: boolean }) {
  const { g, set } = useContext(FormCtx)
  return (
    <Field label={label} htmlFor={k} required={required}>
      {area ? <Textarea id={k} rows={2} value={g(k)} onChange={(e) => set(k, e.target.value)} /> : <Input id={k} type={type} value={g(k)} onChange={(e) => set(k, e.target.value)} onBlur={NAME_FIELDS.includes(k) ? (e) => set(k, tidyName(e.target.value)) : undefined} />}
    </Field>
  )
}

export default function EmployeeForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const [opts, setOpts] = useState<Options | null>(null)
  const [v, setV] = useState<V>({ status: 'active' })
  const [existing, setExisting] = useState<FormData_ | null>(null)
  const [picture, setPicture] = useState<File | null>(null)
  const [docs, setDocs] = useState<{ title: string; file: File | null }[]>([{ title: '', file: null }])
  const [docDel, setDocDel] = useState<{ id: number; title: string } | null>(null)
  async function removeDoc() {
    if (!docDel) return
    try { await api(`/api/app/employees/documents/${docDel.id}/delete/`, { method: 'POST', body: {} }); setExisting((e) => (e ? { ...e, documents: e.documents.filter((x) => x.id !== docDel.id) } : e)); toast.success('Document deleted.') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not delete the document.') }
    finally { setDocDel(null) }
  }
  const [tab, setTab] = useState<Tab>('personal')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState<string[] | null>(null)

  useEffect(() => {
    api<Options>('/api/app/employees/form-options/').then(setOpts).catch((e) => setLoadError(e.message))
    if (id) api<FormData_>(`/api/app/employees/${id}/form/`).then((r) => { setExisting(r); setV(r.values) }).catch((e) => setLoadError(e.message))
  }, [id])

  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }))
  const g = (k: string) => v[k] ?? ''
  const relaxed = RELAXED.includes(v.status)

  function pickDepartment(dept: string) {
    // Same as the classic form: a department fills the two manager boxes unless somebody chose them by hand.
    const d = opts?.dept_manager_defaults[dept]
    const prev = opts?.dept_manager_defaults[g('department')]
    setV((p) => ({
      ...p, department: dept,
      reporting_person_name: !p.reporting_person_name || p.reporting_person_name === prev?.rp ? (d?.rp && opts?.manager_names.includes(d.rp) ? d.rp : '') : p.reporting_person_name,
      performance_manager: !p.performance_manager || p.performance_manager === prev?.pm ? (d?.pm && opts?.manager_names.includes(d.pm) ? d.pm : '') : p.performance_manager,
    }))
  }

  async function send() {
    setSaving(true); setError('')
    const fd = new FormData()
    Object.entries(v).forEach(([k, val]) => fd.append(k, val ?? ''))
    if (picture) fd.append('profile_picture', picture)
    docs.forEach((d, i) => { if (d.title.trim() && d.file) { fd.append(`document_title_${i}`, d.title.trim()); fd.append(`document_file_${i}`, d.file) } })
    try {
      await api(editing ? `/api/app/employees/${id}/edit/` : '/api/app/employees/create/', { method: 'POST', form: fd })
      toast.success(editing ? 'Employee updated.' : 'Employee created.')
      navigate('/employees')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally { setSaving(false) }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const m = missing(v)
    if (m.identity.length) { setError(`Please fill: ${m.identity.join(', ')}.`); setTab('personal'); return }
    if (relaxed) {
      if (m.details.length) { setConfirm(m.details); return }    // asks first, then saves
    } else if (m.details.length) { setError(`Please fill: ${m.details.join('; ')}.`); return }
    void send()
  }

  const grid = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
  const deptOptions = useMemo(() => (opts?.departments ?? []).map((d) => ({ value: String(d.id), label: `${'— '.repeat(d.depth)}${d.name}` })), [opts])
  const managers = (opts?.manager_names ?? []).map((n) => ({ value: n, label: n }))
  const keepOld = (k: string) => (g(k) && !(opts?.manager_names ?? []).includes(g(k)) ? [{ value: g(k), label: `${g(k)} (not an active employee)` }] : [])

  if (loadError) return <Alert variant="danger" title={loadError} />
  if (!opts || (editing && !existing)) return <div className="grid gap-3"><Skeleton className="h-10 w-64" /><Skeleton className="h-96 w-full" /></div>

  return (
    <FormCtx.Provider value={{ g, set }}>
      <PageHeader title={editing ? `Edit ${existing?.full_name}` : 'Add Employee'} description={editing ? 'Change anything and save.' : 'A login account is made automatically. Leave the password empty to generate one.'}
        actions={<Button asChild variant="outline" size="sm"><Link to="/employees">Back to employees</Link></Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <form onSubmit={submit} className="grid gap-4">
        <div className="overflow-x-auto"><Segmented value={tab} onValueChange={setTab} options={TABS.map(([value, label]) => ({ value, label }))} /></div>
        <Card className="grid gap-5 p-5">
          {tab === 'personal' && (
            <div className={grid}>
              <Pick k="salutation" label="Salutation" options={opts.salutation} />
              <Txt k="first_name" label="First name" required /><Txt k="middle_name" label="Middle name" /><Txt k="last_name" label="Last name" required />
              <Pick k="gender" label="Gender" options={opts.gender} />
              <Txt k="date_of_birth" label="Date of birth" type="date" required={!relaxed} />
              <Pick k="marital_status" label="Marital status" options={opts.marital_status} />
              <Txt k="date_of_marriage" label="Date of marriage" type="date" />
              <Pick k="blood_group" label="Blood group" options={opts.blood_group} />
              <Txt k="national_id" label="Aadhar card number" required />
              <Txt k="emp_id" label="Employee ID" />
              <Pick k="status" label="Status" options={opts.status} />
              {v.status === 'on_notice' && <Txt k="notice_period_end_date" label="Notice period end date" type="date" />}
              <Txt k="last_day_of_working" label="Last day of working" type="date" />
              <Field label={editing ? 'New password' : 'Password'} htmlFor="password" hint={editing ? 'Leave empty to keep the current one.' : 'Leave empty to generate one.'}>
                <PasswordInput id="password" autoComplete="new-password" value={g('password')} onChange={(e) => set('password', e.target.value)} />
              </Field>
              <Field label="Profile picture" htmlFor="profile_picture" hint={existing?.profile_picture && !picture ? 'A picture is already set; choose a file to replace it.' : undefined}>
                <FileInput id="profile_picture" accept="image/*" maxMB={5} file={picture} onFile={setPicture} />
              </Field>
            </div>
          )}
          {tab === 'contact' && (
            <>
              <div className={grid}><Txt k="phone_number" label="Phone" /><Txt k="phone_number_2" label="Alternate phone" /><Txt k="company_mobile" label="Company mobile" />
                <Txt k="email" label="Primary email (login)" type="email" required /><Txt k="personal_email" label="Personal email" type="email" /><Txt k="company_email" label="Company email" type="email" /></div>
              <div className="grid gap-4 sm:grid-cols-2"><Txt k="present_address" label="Present address" area required={!relaxed} /><Txt k="permanent_address" label="Permanent address" area required={!relaxed} /></div>
            </>
          )}
          {tab === 'employment' && (
            <>
              <div className={grid}>
                <Pick k="company" label="Company" options={opts.companies.map((c) => ({ value: String(c.id), label: c.name }))} />
                <Field label="Department" htmlFor="department">
                  <Select value={g('department') || NONE} onValueChange={(x) => pickDepartment(x === NONE ? '' : x)}>
                    <SelectTrigger id="department"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value={NONE}>—</SelectItem>{deptOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Pick k="designation" label="Designation" options={opts.designations.map((d) => ({ value: String(d.id), label: d.title }))} />
                <Txt k="date_joined" label="Date joined" type="date" />
                <Pick k="work_team" label="Work team" options={opts.work_team} /><Txt k="plant_name" label="Plant name" />
                <Txt k="grade" label="Grade" />
                <Pick k="reporting_person_name" label="Reporting person" options={[...keepOld('reporting_person_name'), ...managers]} />
                <Pick k="performance_manager" label="Performance manager" options={[...keepOld('performance_manager'), ...managers]} />
              </div>
              <h3 className="text-sm font-semibold">Benefits and compliance</h3>
              <div className={grid}><Txt k="uan_no" label="UAN number" /><Txt k="esic_no" label="ESIC number" /><Txt k="leaves_applicable_from" label="Leaves applicable from" type="date" />
                <Txt k="half_day_applicable_from" label="Half day applicable from" type="date" /><Txt k="increment_applicable_from" label="Increment applicable from" type="date" /><Txt k="pf_applicable_from" label="PF applicable from" type="date" /></div>
              <Txt k="notes" label="Notes" area />
            </>
          )}
          {tab === 'emergency' && [['', 'Emergency contact 1'], ['_2', 'Emergency contact 2']].map(([s, t]) => (
            <div key={s} className="grid gap-3"><h3 className="text-sm font-semibold">{t}</h3>
              <div className={grid}><Txt k={`emergency_contact${s}_name`} label="Name" /><Txt k={`emergency_contact${s}_number`} label="Number" /><Txt k={`emergency_contact${s}_relation`} label="Relation" /></div></div>
          ))}
          {tab === 'references' && [1, 2].map((n) => (
            <div key={n} className="grid gap-3"><h3 className="text-sm font-semibold">Reference {n}{n === 1 ? '' : ' (optional if reference 1 is complete)'}</h3>
              <div className={grid}><Txt k={`reference_${n}_name`} label="Name" /><Txt k={`reference_${n}_contact`} label="Contact" /><Txt k={`reference_${n}_detail`} label="Detail" /></div>
              <Txt k={`reference_${n}_address`} label="Address" area /></div>
          ))}
          {tab === 'education' && (
            <>
              <h3 className="text-sm font-semibold">Education</h3>
              {EDU.map(([r, label, must]) => (
                <div key={r} className="grid gap-2"><div className="text-[13px] font-medium">{label}{must && <span className="text-destructive"> *</span>}</div>
                  <div className="grid gap-3 sm:grid-cols-4"><Txt k={`edu_name_${r}`} label="Course / degree" /><Txt k={`edu_univ_${r}`} label="University / board" /><Txt k={`edu_year_${r}`} label="Passing year" /><Txt k={`edu_grade_${r}`} label="Percentage / grade" /></div></div>
              ))}
              <h3 className="mt-2 text-sm font-semibold">Experience</h3>
              {EXP.map(([r, label, must]) => (
                <div key={r} className="grid gap-2"><div className="text-[13px] font-medium">{label}{must && <span className="text-destructive"> *</span>}</div>
                  <div className="grid gap-3 sm:grid-cols-4"><Txt k={`exp_org_${r}`} label="Organisation" /><Txt k={`exp_desig_${r}`} label="Designation" /><Txt k={`exp_duration_${r}`} label="Duration" /><Txt k={`exp_salary_${r}`} label="Salary" /></div></div>
              ))}
            </>
          )}
          {tab === 'policy' && <div className={grid}>{POLICY.map(([k, label]) => <Txt key={k} k={`policy_${k}`} label={label} type={k.endsWith('dob') ? 'date' : 'text'} required={!relaxed} />)}</div>}
          {tab === 'documents' && (
            <>
              {existing && existing.documents.length > 0 && (
                <div className="grid gap-1.5"><h3 className="text-sm font-semibold">Uploaded documents</h3>
                  <ul className="grid gap-1 text-sm">{existing.documents.map((d) => <li key={d.id} className="flex items-center gap-2"><a className="text-primary underline-offset-2 hover:underline" href={d.url} target="_blank" rel="noreferrer">{d.title}</a><Button type="button" variant="ghost" size="xs" aria-label={`Delete ${d.title}`} onClick={() => setDocDel({ id: d.id, title: d.title })}><TrashIcon /></Button></li>)}</ul></div>
              )}
              <h3 className="text-sm font-semibold">Add documents</h3>
              {docs.map((d, i) => (
                <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <Field label="Title" htmlFor={`dt${i}`}><Input id={`dt${i}`} value={d.title} onChange={(e) => setDocs((p) => p.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></Field>
                  <Field label="File" htmlFor={`df${i}`}><FileInput id={`df${i}`} file={d.file} onFile={(f) => setDocs((p) => p.map((x, j) => (j === i ? { ...x, file: f } : x)))} /></Field>
                  <Button type="button" variant="ghost" size="sm" aria-label="Remove document" disabled={docs.length === 1} onClick={() => setDocs((p) => p.filter((_, j) => j !== i))}><TrashIcon /></Button>
                </div>
              ))}
              <div><Button type="button" variant="outline" size="sm" onClick={() => setDocs((p) => [...p, { title: '', file: null }])}><PlusIcon /> Add another</Button></div>
            </>
          )}
        </Card>
        <div className="flex justify-end gap-2">
          <Button asChild variant="outline"><Link to="/employees">Cancel</Link></Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create employee'}</Button>
        </div>
      </form>
      <Dialog open={confirm !== null} onOpenChange={(o) => { if (!o) setConfirm(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Some details are missing</DialogTitle>
            <DialogDescription>These are not filled: {confirm?.join(', ')}. Are you sure you want to save this employee as {v.status === 'on_notice' ? 'On Notice Period' : 'Inactive'}?</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setConfirm(null)}>Go back</Button><Button onClick={() => { setConfirm(null); void send() }}>Yes, save anyway</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={docDel !== null} onOpenChange={(o) => { if (!o) setDocDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{docDel?.title}”?</DialogTitle><DialogDescription>The file is removed for good. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setDocDel(null)}>Cancel</Button><Button variant="destructive" onClick={() => void removeDoc()}>Delete</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </FormCtx.Provider>
  )
}
