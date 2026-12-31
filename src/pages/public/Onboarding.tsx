import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { CameraIcon, CheckCircleIcon, ClockIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { api, ApiError } from '@/lib/api'
import { NAME_FIELDS, tidyName } from '@/lib/format'
import { PublicShell, type Company } from './PublicShell'

type V = Record<string, string>
interface State {
  company: Company; state: 'form' | 'already_submitted' | 'expired'; status?: string; first_name?: string; selfie?: string; policies_html?: string
  defaults?: Record<string, unknown> & { education_info?: Record<string, Record<string, string>>; experience_info?: Record<string, Record<string, string>> }
}

const STEPS = [['Personal', 'Basic details'], ['Address', 'Location info'], ['Emergency', 'Contact info'], ['Edu & Exp', 'Academic & work'], ['References', 'Referee info'], ['Policy details', 'Policy info'], ['Policies', 'Company rules'], ['Verify', 'Review & submit']]
const EDU: [string, string, boolean][] = [['ssc', 'S.S.C', true], ['hsc', 'H.S.C', true], ['graduation_diploma', 'Diploma / Graduation', true], ['post_graduation', 'Post graduation', false], ['other_course', 'Other course', false]]
const EXP: [string, string, boolean][] = [['current_employer', 'Current employer', true], ['previous_employer_1', 'Previous employer 1', false], ['previous_employer_2', 'Previous employer 2', false], ['previous_employer_3', 'Previous employer 3', false]]
const POLICY_FIELDS: [string, string, string?][] = [['policy_name', 'Policy holder name'], ['policy_department', 'Department'], ['policy_dob', 'Date of birth', 'date'], ['policy_mobile', 'Mobile number'], ['policy_email', 'Email ID', 'email'],
  ['policy_height', 'Height'], ['policy_weight', 'Weight'], ['policy_pan', 'PAN'], ['policy_aadhar', 'Aadhaar']]
const NOMINEE_FIELDS: [string, string, string?][] = [['policy_nominee_name', 'Nominee name'], ['policy_nominee_dob', 'Nominee date of birth', 'date'], ['policy_nominee_relation', 'Relation with nominee'], ['policy_nominee_mobile', 'Nominee mobile number']]
const ALL_POLICY = [...POLICY_FIELDS, ...NOMINEE_FIELDS]
const SKIP = '__none__'
/** The policy text brings its own look; this only gives it the page's kind of font and lets the frame do the scrolling. */
const FRAME_STYLE = '<style>html{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}.policies-wrapper{max-height:none!important;overflow:visible!important}</style>'
const flat = (d: State['defaults']): V => {
  const v: V = {}
  Object.entries(d ?? {}).forEach(([k, x]) => { if (typeof x === 'string') v[k] = x })
  EDU.forEach(([r]) => { const e = d?.education_info?.[r] ?? {}; v[`edu_name_${r}`] = e.name ?? ''; v[`edu_univ_${r}`] = e.university ?? ''; v[`edu_year_${r}`] = e.passing_year ?? ''; v[`edu_grade_${r}`] = e.percentage ?? '' })
  EXP.forEach(([r]) => { const e = d?.experience_info?.[r] ?? {}; v[`exp_org_${r}`] = e.organisation ?? ''; v[`exp_desig_${r}`] = e.designation ?? ''; v[`exp_duration_${r}`] = e.duration ?? ''; v[`exp_salary_${r}`] = e.salary ?? '' })
  return v
}

/** The candidate's onboarding form (old address /onboarding/<token>/): 8 steps, an e-mailed code to confirm, then submit. */
export default function Onboarding() {
  const { token } = useParams()
  const draftKey = `onboarding_draft_${token}`
  const [s, setS] = useState<State | null>(null)
  const [missing, setMissing] = useState(false)
  const [v, setV] = useState<V>({})
  const [step, setStep] = useState(1)
  const [selfie, setSelfie] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [declared, setDeclared] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpOk, setOtpOk] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api<State>(`/api/app/public/onboarding/${token}/`).then((r) => {
      setS(r)
      if (r.state !== 'form') return
      const base = flat(r.defaults)
      let draft: V = {}
      try { draft = JSON.parse(localStorage.getItem(draftKey) ?? '{}') } catch { /* ignore a broken draft */ }
      setV({ ...base, ...draft }); setPreview(r.selfie ?? '')
    }).catch((e) => { if (e instanceof ApiError && e.status === 404) setMissing(true); else setError(e instanceof Error ? e.message : 'Could not open this form.') })
  }, [token, draftKey])
  useEffect(() => { if (s?.state === 'form' && Object.keys(v).length) { try { localStorage.setItem(draftKey, JSON.stringify(v)) } catch { /* full or blocked */ } } }, [v, s, draftKey])
  useEffect(() => { top.current?.scrollIntoView({ block: 'start' }) }, [step])

  const set = (k: string, val: string) => setV((x) => ({ ...x, [k]: val }))
  const txt = (k: string, label: string, o: { type?: string; required?: boolean; placeholder?: string; area?: boolean } = {}) => (
    <Field label={label} required={o.required} htmlFor={`ob-${k}`}>
      {o.area ? <Textarea id={`ob-${k}`} rows={3} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
        : <Input id={`ob-${k}`} type={o.type ?? 'text'} placeholder={o.placeholder} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} onBlur={NAME_FIELDS.includes(k) ? (e) => set(k, tidyName(e.target.value)) : undefined} />}
    </Field>)
  const pick = (k: string, label: string, opts: [string, string][]) => (
    <Field label={label} htmlFor={`ob-${k}`}>
      <Select value={v[k] || SKIP} onValueChange={(x) => set(k, x === SKIP ? '' : x)}>
        <SelectTrigger id={`ob-${k}`}><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={SKIP}>—</SelectItem>{opts.map(([val, l]) => <SelectItem key={val} value={val}>{l}</SelectItem>)}</SelectContent>
      </Select></Field>)

  const filled = (...keys: string[]) => keys.every((k) => (v[k] ?? '').trim())
  /** Same rules, same words as the old form's steps (and the server checks them again on submit). */
  function check(n: number): string {
    if (n === 1) {
      if (!selfie && !preview) return 'Upload Selfie / Photo is mandatory.'
      if (!filled('first_name')) return 'First Name is mandatory.'
      if (!filled('last_name')) return 'Last Name is mandatory.'
      if (!filled('national_id')) return 'Aadhar card number is mandatory.'
    }
    if (n === 2) { if (!filled('present_address')) return 'Present Address is mandatory.'; if (!filled('permanent_address')) return 'Permanent Address is mandatory.' }
    if (n === 3 && !filled('emergency_contact_name', 'emergency_contact_number', 'emergency_contact_relation')) return 'Emergency Contact 1 (Name, Number, and Relation) is mandatory.'
    if (n === 4) {
      for (const [r, label, must] of EDU) if (must && !filled(`edu_name_${r}`, `edu_univ_${r}`, `edu_year_${r}`, `edu_grade_${r}`)) return `Please fill all columns for mandatory Education details: ${label}.`
      if (!filled('exp_org_current_employer', 'exp_desig_current_employer', 'exp_duration_current_employer', 'exp_salary_current_employer')) return 'Please fill all columns for mandatory Experience details: Current Employer.'
    }
    if (n === 5 && !filled('reference_1_name', 'reference_1_contact', 'reference_1_detail', 'reference_1_address') && !filled('reference_2_name', 'reference_2_contact', 'reference_2_detail', 'reference_2_address'))
      return 'At least one Professional Reference (Name, Contact, Relation, and Address) is mandatory.'
    if (n === 6) for (const [k, label] of ALL_POLICY) if (!filled(k)) return `${label} is mandatory in Policy Details.`
    if (n === 7 && !v.policies_acknowledged) return 'Please acknowledge that you have read and understood all corporate policies.'
    return ''
  }
  function go(to: number) {
    if (to > step) for (let n = step; n < to; n++) { const e = check(n); if (e) { setError(e); setStep(n); return } }
    setError(''); setStep(to)
  }
  const form = (extra: Record<string, string>) => { const fd = new FormData(); Object.entries({ ...v, ...extra }).forEach(([k, x]) => fd.append(k, x)); if (selfie) fd.append('selfie', selfie); return fd }
  async function sendOtp() {
    if (!declared) return setError('Please tick the declaration before asking for a code.')
    setBusy(true); setError(''); setMsg('')
    try { await api(`/api/app/public/onboarding/${token}/`, { method: 'POST', form: (() => { const fd = new FormData(); fd.append('action', 'send_otp'); fd.append('email', v.personal_email ?? ''); return fd })() }); setOtpSent(true); setMsg('We sent a 6 digit code to your email.') }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not send the code.') } finally { setBusy(false) }
  }
  async function verify() {
    setBusy(true); setError('')
    try { const fd = new FormData(); fd.append('action', 'verify_otp'); fd.append('otp', otp.trim()); await api(`/api/app/public/onboarding/${token}/`, { method: 'POST', form: fd }); setOtpOk(true); setMsg('Code verified.') }
    catch (e) { setOtpOk(false); setError(e instanceof Error ? e.message : 'Could not check the code.') } finally { setBusy(false) }
  }
  async function submit() {
    for (let n = 1; n <= 7; n++) { const e = check(n); if (e) { setError(e); setStep(n); return } }
    if (!declared || !otpOk) return setError('Please tick the declaration and verify the code first.')
    setBusy(true); setError('')
    try { await api(`/api/app/public/onboarding/${token}/`, { method: 'POST', form: form({ otp: otp.trim() }) }); localStorage.removeItem(draftKey); setSubmitted(true) }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not submit the form.'); setBusy(false) }
  }
  const pct = useMemo(() => Math.round(((step - 1) / (STEPS.length - 1)) * 100), [step])
  const policies = s?.policies_html

  const notice = (icon: React.ReactNode, title: string, lines: string[], tone = 'text-success bg-success/10') => (
    <Card className="mx-auto max-w-xl p-10 text-center"><span className={`mx-auto grid size-14 place-items-center rounded-full ${tone}`}>{icon}</span>
      <h1 className="mt-4 text-xl font-semibold">{title}</h1>{lines.map((l) => <p key={l} className="mt-1 text-sm text-muted-foreground">{l}</p>)}</Card>)

  return (
    <PublicShell company={s?.company ?? null} subtitle="Onboarding">
      {missing && notice(<ClockIcon className="size-7" />, 'This link is not valid', ['Please ask HR to send you a new onboarding link.'], 'text-destructive bg-destructive/10')}
      {!s && !missing && !error && <Skeleton className="h-96 w-full" />}
      {!s && error && <Alert variant="danger" title={error} />}
      {s?.state === 'expired' && notice(<ClockIcon className="size-7" />, 'Link expired', ['This onboarding link has expired (2-hour limit). Please contact HR to generate a new link.'], 'text-warning bg-warning/10')}
      {s?.state === 'already_submitted' && notice(<CheckCircleIcon className="size-7" />, 'Form already submitted', s.status === 'approved' ? ['This onboarding profile has already been approved.', 'Your profile details have been transferred to the Employee Registry.'] : s.status === 'rejected' ? ['This onboarding submission was rejected.', 'Please contact HR for more information.'] : ['Your form has been submitted and is waiting for HR review.', 'You do not need to do anything else.'])}
      {submitted && notice(<CheckCircleIcon className="size-7" />, 'Thank you!', ['Your form has been submitted.', 'HR will review your details and update your profile.'])}

      {s?.state === 'form' && !submitted && (
        <div ref={top} className="mx-auto grid max-w-4xl gap-4">
          <div><h1 className="text-2xl font-bold tracking-tight">Onboarding profile form</h1>
            <p className="text-sm text-muted-foreground">Hi {s.first_name || 'there'}, please fill in your details carefully. Your answers are kept on this device as you type.</p></div>
          <Card className="p-4">
            <div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Step {step} of {STEPS.length}</span><span>{pct}% completed</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
            <ol className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {STEPS.map(([a, b], i) => (
                <li key={a}><button type="button" onClick={() => go(i + 1)} className={`w-full rounded-lg border px-1 py-2 text-center text-xs transition-colors ${i + 1 === step ? 'border-primary bg-primary-soft text-primary' : i + 1 < step ? 'border-success/30 bg-success/5 text-success' : 'text-muted-foreground hover:bg-secondary'}`}>
                  <span className="block font-semibold">{i + 1}. {a}</span><span className="hidden text-[10px] sm:block">{b}</span></button></li>))}
            </ol>
          </Card>
          {error && <Alert variant="danger" title={error} />}

          <Card className="grid gap-4 p-5">
            {step === 1 && <>
              <div className="flex flex-col items-center gap-1">
                <label className="relative grid size-28 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-dashed bg-secondary text-muted-foreground hover:border-primary">
                  {preview ? <img src={preview} alt="Your photo" className="size-full object-cover" /> : <CameraIcon className="size-8" />}
                  <input type="file" accept="image/*" className="sr-only" aria-label="Upload selfie"
                    onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 5 * 1024 * 1024) { setError('The photo must be under 5 MB.'); return } setError(''); setSelfie(f); setPreview(URL.createObjectURL(f)) }} />
                </label>
                <p className="text-sm font-medium">Upload selfie / photo <span className="text-destructive">*</span></p><p className="text-xs text-muted-foreground">Click the circle. JPG or PNG.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-4">
                {pick('salutation', 'Salutation', ['Mr', 'Mrs', 'Miss', 'Ms', 'Dr'].map((x) => [x, x]))}
                {txt('first_name', 'First name', { required: true })}{txt('middle_name', 'Middle name')}{txt('last_name', 'Last name', { required: true })}
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {pick('blood_group', 'Blood group', ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((x) => [x, x]))}
                {txt('phone_number', 'Personal mobile number', { placeholder: 'Primary' })}{txt('phone_number_2', 'Mobile number 2', { placeholder: 'Alternate' })}
                {txt('personal_email', 'Personal email', { type: 'email' })}{txt('date_of_birth', 'Date of birth', { type: 'date' })}
                {pick('gender', 'Gender', [['male', 'Male'], ['female', 'Female'], ['other', 'Other']])}
                {pick('marital_status', 'Marital status', [['single', 'Single'], ['married', 'Married'], ['divorced', 'Divorced'], ['widowed', 'Widowed']])}
                {txt('national_id', 'Aadhar card number', { required: true })}
              </div></>}
            {step === 2 && <>{txt('present_address', 'Present / current address', { required: true, area: true })}{txt('permanent_address', 'Permanent address', { required: true, area: true })}</>}
            {step === 3 && <>
              <h2 className="font-semibold">Contact 1 <span className="text-destructive">*</span></h2>
              <div className="grid gap-4 sm:grid-cols-3">{txt('emergency_contact_name', 'Name', { required: true })}{txt('emergency_contact_number', 'Phone', { required: true })}{txt('emergency_contact_relation', 'Relationship', { required: true })}</div>
              <h2 className="font-semibold">Contact 2</h2>
              <div className="grid gap-4 sm:grid-cols-3">{txt('emergency_contact_2_name', 'Name')}{txt('emergency_contact_2_number', 'Phone')}{txt('emergency_contact_2_relation', 'Relationship')}</div></>}
            {step === 4 && <>
              <h2 className="font-semibold">Education <span className="text-xs font-normal text-muted-foreground">S.S.C, H.S.C and Graduation / Diploma are mandatory *</span></h2>
              {EDU.map(([r, label, must]) => (
                <div key={r} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-4"><p className="text-sm font-medium sm:col-span-4">{label}{must && <span className="text-destructive"> *</span>}</p>
                  {txt(`edu_name_${r}`, 'Degree / certificate')}{txt(`edu_univ_${r}`, 'University / college')}{txt(`edu_year_${r}`, 'Passing year', { placeholder: 'YYYY' })}{txt(`edu_grade_${r}`, 'Percentage / grade')}</div>))}
              <h2 className="font-semibold">Experience <span className="text-xs font-normal text-muted-foreground">Current employer is mandatory *</span></h2>
              {EXP.map(([r, label, must]) => (
                <div key={r} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-4"><p className="text-sm font-medium sm:col-span-4">{label}{must && <span className="text-destructive"> *</span>}</p>
                  {txt(`exp_org_${r}`, 'Organisation')}{txt(`exp_desig_${r}`, 'Designation')}{txt(`exp_duration_${r}`, 'Duration')}{txt(`exp_salary_${r}`, 'Salary')}</div>))}</>}
            {step === 5 && <><p className="text-sm text-muted-foreground">At least one reference needs all four boxes.</p>
              {[1, 2].map((n) => (<div key={n} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2"><p className="text-sm font-medium sm:col-span-2">Reference {n}</p>
                {txt(`reference_${n}_name`, 'Name')}{txt(`reference_${n}_contact`, 'Contact')}{txt(`reference_${n}_detail`, 'Relation / detail')}{txt(`reference_${n}_address`, 'Address')}</div>))}</>}
            {step === 6 && <>
              <h2 className="font-semibold">Policy holder information</h2>
              <div className="grid gap-4 sm:grid-cols-3">{POLICY_FIELDS.map(([k, l, t]) => <div key={k}>{txt(k, l, { required: true, type: t })}</div>)}</div>
              <h2 className="font-semibold">Nominee details</h2>
              <div className="grid gap-4 sm:grid-cols-2">{NOMINEE_FIELDS.map(([k, l, t]) => <div key={k}>{txt(k, l, { required: true, type: t })}</div>)}</div></>}
            {step === 7 && <>
              <p className="text-sm text-muted-foreground">Please read the policy document, then tick the box below.</p>
              {/* The policy text comes with its own styles, so it sits in its own frame and cannot change this page. */}
              <iframe title="Corporate policies" srcDoc={FRAME_STYLE + (policies ?? '')} sandbox="allow-same-origin" className="h-[520px] w-full rounded-lg border bg-white" />
              <label className="flex items-start gap-2 text-sm"><Checkbox checked={!!v.policies_acknowledged} onCheckedChange={(c) => set('policies_acknowledged', c ? new Date().toISOString() : '')} />
                <span>I confirm that I have read and understood all the policies stated in the document above.</span></label></>}
            {step === 8 && <>
              <p className="text-sm text-muted-foreground">Check your details, then ask for a code. We email it to you; type it in to submit.</p>
              <label className="flex items-start gap-2 rounded-lg border p-3 text-sm"><Checkbox checked={declared} onCheckedChange={(c) => setDeclared(!!c)} />
                <span><b>Declaration and agreement.</b> I have carefully read and understood all the policies and the service bond terms and conditions. I have cleared all my concerns, agree to follow them and am ready to start working with {s.company.name}.</span></label>
              <div className="grid gap-3 sm:max-w-sm">
                <Field label="Verification code" htmlFor="ob-otp"><Input id="ob-otp" inputMode="numeric" maxLength={6} placeholder="000000" value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setOtpOk(false) }} /></Field>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" disabled={busy || !declared} onClick={() => void sendOtp()}>{otpSent ? 'Send again' : 'Send code'}</Button>
                  <Button type="button" variant="outline" disabled={busy || otp.length < 6 || !otpSent} onClick={() => void verify()}>Check code</Button>
                </div>
                {msg && <p className={`text-sm ${otpOk ? 'text-success' : 'text-muted-foreground'}`}>{msg}</p>}
              </div></>}
          </Card>
          <div className="flex justify-between">
            <Button variant="outline" disabled={step === 1 || busy} onClick={() => go(step - 1)}>Back</Button>
            {step < STEPS.length ? <Button onClick={() => go(step + 1)}>Next</Button> : <Button disabled={busy || !declared || !otpOk} onClick={() => void submit()}>{busy ? 'Submitting…' : 'Submit form'}</Button>}
          </div>
        </div>)}
    </PublicShell>
  )
}
