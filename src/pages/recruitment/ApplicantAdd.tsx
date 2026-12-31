import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { FileInput } from '@/components/shared'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { NAME_FIELDS, tidyName } from '@/lib/format'

const NONE = '__none__'
const QUALS = [['degree', 'Degree'], ['diploma', 'Diploma'], ['certificate', 'Certificate'], ['other', 'Other']]
interface Edu { institution: string; qualification_type: string; field_of_study: string; percentage: string; year: string }
interface Cert { name: string; issuer: string; year: string }
const blankEdu = (): Edu => ({ institution: '', qualification_type: 'degree', field_of_study: '', percentage: '', year: '' })
const blankCert = (): Cert => ({ name: '', issuer: '', year: '' })
const TEXT = ['first_name', 'middle_name', 'last_name', 'email', 'phone', 'current_company', 'current_position', 'total_experience', 'notice_period', 'current_salary', 'expected_salary',
  'linkedin_profile', 'portfolio_website', 'reference', 'skill_names', 'address', 'cover_letter'] as const

export default function ApplicantAdd() {
  const nav = useNavigate()
  const [jobs, setJobs] = useState<{ id: number; title: string }[]>([])
  const [job, setJob] = useState('')
  const [v, setV] = useState<Record<string, string>>({})
  const [resume, setResume] = useState<File | null>(null)
  const [extra, setExtra] = useState<File | null>(null)
  const [edu, setEdu] = useState<Edu[]>([])
  const [certs, setCerts] = useState<Cert[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<{ jobs: { id: number; title: string }[] }>('/api/app/recruitment/applicants/form/').then((r) => setJobs(r.jobs)).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])
  const bind = (k: string) => ({ id: `ap-${k}`, value: v[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value }),
    onBlur: NAME_FIELDS.includes(k) ? (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: tidyName(e.target.value) }) : undefined })
  async function save() {
    if (!v.first_name?.trim() || !v.last_name?.trim() || !v.email?.trim()) return setError('First name, last name and email are required.')
    setBusy(true); setError('')
    const fd = new FormData()
    TEXT.forEach((k) => fd.append(k, v[k] ?? ''))
    fd.append('job_opening', job)
    if (resume) fd.append('resume', resume)
    if (extra) fd.append('additional_documents', extra)
    fd.append('education_json', JSON.stringify(edu.filter((e) => e.institution.trim() || e.field_of_study.trim() || e.percentage.trim() || e.year.trim())))
    fd.append('certifications_json', JSON.stringify(certs.filter((c) => c.name.trim() || c.issuer.trim() || c.year.trim())))
    try { const r = await api<{ id: number }>('/api/app/recruitment/applicants/create/', { method: 'POST', form: fd }); toast.success('Applicant added.'); nav(`/recruitment/applicants/${r.id}`) }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Add applicant" description="For people who did not use the online application form." actions={<Button variant="outline" asChild><Link to="/recruitment/applicants">Back to list</Link></Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="grid gap-3 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Job opening" hint="Optional." htmlFor="ap-job">
          <Select value={job || NONE} onValueChange={(x) => setJob(x === NONE ? '' : x)}><SelectTrigger id="ap-job" aria-label="Job opening"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={NONE}>No specific opening</SelectItem>{jobs.map((j) => <SelectItem key={j.id} value={String(j.id)}>{j.title}</SelectItem>)}</SelectContent></Select></Field></div>
        <Field label="First name" required htmlFor="ap-first_name"><Input {...bind('first_name')} /></Field>
        <Field label="Middle name" htmlFor="ap-middle_name"><Input {...bind('middle_name')} /></Field>
        <Field label="Last name" required htmlFor="ap-last_name"><Input {...bind('last_name')} /></Field>
        <Field label="Email" required htmlFor="ap-email"><Input type="email" {...bind('email')} /></Field>
        <Field label="Phone" htmlFor="ap-phone"><Input {...bind('phone')} /></Field>
        <Field label="Total experience (years)" htmlFor="ap-total_experience"><Input type="number" min={0} {...bind('total_experience')} /></Field>
        <Field label="Current company" htmlFor="ap-current_company"><Input {...bind('current_company')} /></Field>
        <Field label="Current position" htmlFor="ap-current_position"><Input {...bind('current_position')} /></Field>
        <Field label="Notice period (days)" htmlFor="ap-notice_period"><Input type="number" min={0} {...bind('notice_period')} /></Field>
        <Field label="Current salary" htmlFor="ap-current_salary"><Input type="number" min={0} {...bind('current_salary')} /></Field>
        <Field label="Expected salary" htmlFor="ap-expected_salary"><Input type="number" min={0} {...bind('expected_salary')} /></Field>
        <Field label="Reference" hint="Who referred them." htmlFor="ap-reference"><Input {...bind('reference')} /></Field>
        <Field label="LinkedIn" htmlFor="ap-linkedin_profile"><Input type="url" {...bind('linkedin_profile')} /></Field>
        <Field label="Portfolio website" htmlFor="ap-portfolio_website"><Input type="url" {...bind('portfolio_website')} /></Field>
        <div className="sm:col-span-2"><Field label="Skills" hint="Separate with commas." htmlFor="ap-skill_names"><Input {...bind('skill_names')} /></Field></div>
        <div className="sm:col-span-2"><Field label="Address" htmlFor="ap-address"><Textarea rows={2} {...bind('address')} /></Field></div>
        <div className="sm:col-span-2"><Field label="Cover letter" htmlFor="ap-cover_letter"><Textarea rows={3} {...bind('cover_letter')} /></Field></div>
        <div className="grid gap-2 sm:col-span-2">
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Education</h3><Button type="button" size="sm" variant="outline" onClick={() => setEdu([...edu, blankEdu()])}><PlusIcon /> Add education</Button></div>
          {edu.map((e, i) => (
            <div key={i} className="grid items-end gap-2 rounded-md border p-3 sm:grid-cols-[1.4fr_1fr_1.2fr_0.7fr_0.6fr_auto]">
              <Field label="College / school" htmlFor={`ed-i${i}`}><Input id={`ed-i${i}`} value={e.institution} onChange={(x) => setEdu(edu.map((r, j) => (j === i ? { ...r, institution: x.target.value } : r)))} /></Field>
              <Field label="Type" htmlFor={`ed-t${i}`}><Select value={e.qualification_type} onValueChange={(v) => setEdu(edu.map((r, j) => (j === i ? { ...r, qualification_type: v } : r)))}><SelectTrigger id={`ed-t${i}`} aria-label="Type"><SelectValue /></SelectTrigger><SelectContent>{QUALS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></Field>
              <Field label="Field of study" htmlFor={`ed-f${i}`}><Input id={`ed-f${i}`} value={e.field_of_study} onChange={(x) => setEdu(edu.map((r, j) => (j === i ? { ...r, field_of_study: x.target.value } : r)))} /></Field>
              <Field label="Marks" htmlFor={`ed-p${i}`}><Input id={`ed-p${i}`} placeholder="85%" value={e.percentage} onChange={(x) => setEdu(edu.map((r, j) => (j === i ? { ...r, percentage: x.target.value } : r)))} /></Field>
              <Field label="Year" htmlFor={`ed-y${i}`}><Input id={`ed-y${i}`} value={e.year} onChange={(x) => setEdu(edu.map((r, j) => (j === i ? { ...r, year: x.target.value } : r)))} /></Field>
              <Button type="button" variant="ghost" size="sm" aria-label="Remove education" onClick={() => setEdu(edu.filter((_, j) => j !== i))}><TrashIcon /></Button>
            </div>
          ))}
        </div>
        <div className="grid gap-2 sm:col-span-2">
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Certifications</h3><Button type="button" size="sm" variant="outline" onClick={() => setCerts([...certs, blankCert()])}><PlusIcon /> Add certification</Button></div>
          {certs.map((c, i) => (
            <div key={i} className="grid items-end gap-2 rounded-md border p-3 sm:grid-cols-[1.5fr_1.2fr_0.6fr_auto]">
              <Field label="Certification" htmlFor={`ce-n${i}`}><Input id={`ce-n${i}`} value={c.name} onChange={(x) => setCerts(certs.map((r, j) => (j === i ? { ...r, name: x.target.value } : r)))} /></Field>
              <Field label="Issued by" htmlFor={`ce-i${i}`}><Input id={`ce-i${i}`} value={c.issuer} onChange={(x) => setCerts(certs.map((r, j) => (j === i ? { ...r, issuer: x.target.value } : r)))} /></Field>
              <Field label="Year" htmlFor={`ce-y${i}`}><Input id={`ce-y${i}`} value={c.year} onChange={(x) => setCerts(certs.map((r, j) => (j === i ? { ...r, year: x.target.value } : r)))} /></Field>
              <Button type="button" variant="ghost" size="sm" aria-label="Remove certification" onClick={() => setCerts(certs.filter((_, j) => j !== i))}><TrashIcon /></Button>
            </div>
          ))}
        </div>
        <div className="sm:col-span-2"><Field label="Resume" hint="PDF or Word, up to 10 MB." htmlFor="ap-resume"><FileInput id="ap-resume" accept=".pdf,.doc,.docx" file={resume} onFile={setResume} /></Field></div>
        <div className="sm:col-span-2"><Field label="Other documents" hint="Optional. PDF or Word, up to 10 MB." htmlFor="ap-extra"><FileInput id="ap-extra" accept=".pdf,.doc,.docx" file={extra} onFile={setExtra} /></Field></div>
      </Card>
      <div className="mt-4 flex justify-end gap-2"><Button variant="outline" asChild><Link to="/recruitment/applicants">Cancel</Link></Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Add applicant'}</Button></div>
    </>
  )
}
