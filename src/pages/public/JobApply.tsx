import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CheckCircleIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { FileInput } from '@/components/shared'
import { Field } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { api, ApiError } from '@/lib/api'
import { NAME_FIELDS, tidyName } from '@/lib/format'
import { PublicShell, type Company } from './PublicShell'

const BLANK = { first_name: '', middle_name: '', last_name: '', email: '', phone: '', address: '', current_company: '', current_position: '', total_experience: '', current_salary: '', expected_salary: '',
  notice_period: '', linkedin_profile: '', portfolio_website: '', skills: '', education: '', certifications: '', cover_letter: '' }
type F = typeof BLANK
const MAX_MB = 5

/** Application form for one opening (old address /jobs/<slug>/apply/). */
export default function JobApply() {
  const { slug } = useParams()
  const [job, setJob] = useState<{ title: string } | null>(null)
  const [company, setCompany] = useState<Company | null>(null)
  const [gone, setGone] = useState(false)
  const [f, setF] = useState<F>(BLANK)
  const [resume, setResume] = useState<File | null>(null)
  const [extra, setExtra] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  useEffect(() => { api<{ company: Company; job: { title: string } }>(`/api/app/public/jobs/${slug}/`).then((r) => { setCompany(r.company); setJob(r.job) }).catch((e) => { if (e instanceof ApiError && e.status === 404) setGone(true) }) }, [slug])
  const bind = (k: keyof F) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }),
    onBlur: NAME_FIELDS.includes(k) ? (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: tidyName(e.target.value) }) : undefined })
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!f.first_name.trim() || !f.last_name.trim() || !f.email.trim()) return setError('Please fill your first name, last name and email.')
    if (!resume) return setError('Please attach your resume.')
    setBusy(true); setError('')
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => fd.append(k, v))
    fd.append('resume', resume); if (extra) fd.append('additional_documents', extra)
    try { await api(`/api/app/public/jobs/${slug}/apply/`, { method: 'POST', form: fd }); setDone(true); window.scrollTo({ top: 0 }) } catch (err) { setError(err instanceof Error ? err.message : 'Could not send your application.') } finally { setBusy(false) }
  }
  return (
    <PublicShell company={company}>
      {gone && <Card className="p-8 text-center"><h1 className="text-lg font-semibold">This job is not open any more.</h1><Button asChild className="mt-4"><Link to="/jobs">See open jobs</Link></Button></Card>}
      {!job && !gone && <Skeleton className="h-96 w-full" />}
      {done && job && (
        <Card className="mx-auto max-w-xl p-10 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-success/10 text-success"><CheckCircleIcon className="size-8" /></span>
          <h1 className="mt-4 text-xl font-semibold">Application sent</h1>
          <p className="mt-2 text-sm text-muted-foreground">Thank you for applying for “{job.title}”. We will review it and get back to you within 3 to 5 working days.</p>
          <Button asChild className="mt-6"><Link to="/jobs">See more jobs</Link></Button>
        </Card>)}
      {job && !done && (
        <form onSubmit={(e) => void submit(e)} className="mx-auto grid max-w-3xl gap-5">
          <div><Button asChild variant="ghost" size="sm" className="mb-2"><Link to={`/jobs/${slug}`}>← Back to the job</Link></Button><h1 className="text-2xl font-bold tracking-tight">Apply for {job.title}</h1></div>
          {error && <Alert variant="danger" title={error} />}
          <Card className="grid gap-4 p-5"><h2 className="font-semibold">Personal information</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="First name" required htmlFor="ja-fn"><Input id="ja-fn" {...bind('first_name')} /></Field>
              <Field label="Middle name" htmlFor="ja-mn"><Input id="ja-mn" {...bind('middle_name')} /></Field>
              <Field label="Last name" required htmlFor="ja-ln"><Input id="ja-ln" {...bind('last_name')} /></Field></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" required htmlFor="ja-em"><Input id="ja-em" type="email" {...bind('email')} /></Field>
              <Field label="Phone" htmlFor="ja-ph"><Input id="ja-ph" type="tel" {...bind('phone')} /></Field></div>
            <Field label="Address" htmlFor="ja-ad"><Textarea id="ja-ad" rows={2} {...bind('address')} /></Field></Card>
          <Card className="grid gap-4 p-5"><h2 className="font-semibold">Professional information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Current company" htmlFor="ja-cc"><Input id="ja-cc" {...bind('current_company')} /></Field>
              <Field label="Current position" htmlFor="ja-cp"><Input id="ja-cp" {...bind('current_position')} /></Field></div>
            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Experience (years)" htmlFor="ja-ex"><Input id="ja-ex" type="number" min={0} {...bind('total_experience')} /></Field>
              <Field label="Current salary (₹)" htmlFor="ja-cs"><Input id="ja-cs" type="number" min={0} step="0.01" {...bind('current_salary')} /></Field>
              <Field label="Expected salary (₹)" htmlFor="ja-es"><Input id="ja-es" type="number" min={0} step="0.01" {...bind('expected_salary')} /></Field>
              <Field label="Notice (days)" htmlFor="ja-np"><Input id="ja-np" type="number" min={0} {...bind('notice_period')} /></Field></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="LinkedIn profile" htmlFor="ja-li"><Input id="ja-li" type="url" placeholder="https://" {...bind('linkedin_profile')} /></Field>
              <Field label="Portfolio website" htmlFor="ja-pw"><Input id="ja-pw" type="url" placeholder="https://" {...bind('portfolio_website')} /></Field></div></Card>
          <Card className="grid gap-4 p-5"><h2 className="font-semibold">Skills and qualifications</h2>
            <Field label="Skills" htmlFor="ja-sk"><Textarea id="ja-sk" rows={2} placeholder="Comma separated" {...bind('skills')} /></Field>
            <Field label="Education" htmlFor="ja-ed"><Textarea id="ja-ed" rows={3} {...bind('education')} /></Field>
            <Field label="Certifications" htmlFor="ja-ce"><Textarea id="ja-ce" rows={2} {...bind('certifications')} /></Field></Card>
          <Card className="grid gap-4 p-5"><h2 className="font-semibold">Documents</h2>
            <Field label="Resume / CV" required htmlFor="ja-cv" hint={`PDF, DOC or DOCX, up to ${MAX_MB} MB.`}><FileInput id="ja-cv" accept=".pdf,.doc,.docx" maxMB={MAX_MB} file={resume} onFile={setResume} /></Field>
            <Field label="Additional documents" htmlFor="ja-ad2" hint="Optional. One file."><FileInput id="ja-ad2" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip" maxMB={MAX_MB} file={extra} onFile={setExtra} /></Field>
            <Field label="Cover letter" htmlFor="ja-cl"><Textarea id="ja-cl" rows={5} {...bind('cover_letter')} /></Field></Card>
          <div className="flex justify-end gap-2"><Button asChild variant="outline"><Link to={`/jobs/${slug}`}>Cancel</Link></Button><Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Submit application'}</Button></div>
        </form>)}
    </PublicShell>
  )
}
