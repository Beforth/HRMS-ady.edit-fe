import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { fmtDate, fmtDayTime } from '@/lib/format'
import { statusTone, type AppCaps } from './Applicants'

interface D {
  id: number; name: string; email: string; phone: string; job: string; company: string; position: string; experience: number; status: string; status_display: string
  applied_on: string; middle_name: string; address: string; notice_period: number | null; current_salary: number | null; expected_salary: number | null
  linkedin: string; portfolio: string; cover_letter: string; reference: string; date: string; skills: string[]; hr_notes: string; l1_review: string; l2_review: string; final_decision: string
  resume_url: string; document_url: string
  education: { institution: string; type: string; field: string; percentage: string; year: string }[]
  certifications: { name: string; issuer: string; year: string }[]
  emails: { type: string; subject: string; status: string; sent_at: string; sent_by: string }[]
}
interface Resp { applicant: D; caps: AppCaps; statuses: { value: string; label: string }[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const Line = ({ label, children }: { label: string; children?: React.ReactNode }) => (
  <div className="grid grid-cols-[10rem_1fr] gap-2 text-sm"><span className="text-muted-foreground">{label}</span><span className="break-words">{children || '—'}</span></div>
)
const TYPES = [
  { v: 'application_received', l: 'Application received' }, { v: 'interview_invitation', l: 'Interview invitation' }, { v: 'job_offer', l: 'Job offer' },
  { v: 'application_rejected', l: 'Application rejected' }, { v: 'custom', l: 'Custom message' },
]

function EmailDialog({ id, onClose }: { id: number; onClose: (sent: boolean) => void }) {
  const [f, setF] = useState<Record<string, string>>({ email_type: 'application_received', interview_type: 'In-person', salary_type: 'annually' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const t = f.email_type
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  async function send() {
    setBusy(true); setError('')
    try { await api(`/api/app/recruitment/applicants/${id}/send-email/`, { method: 'POST', body: f }); toast.success('Email sent.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Send email</DialogTitle><DialogDescription>The email is sent to the applicant and saved in their email history.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          <Field label="Email type" htmlFor="em-t">
            <Select value={t} onValueChange={(v) => setF({ ...f, email_type: v })}><SelectTrigger id="em-t" aria-label="Email type"><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map((x) => <SelectItem key={x.v} value={x.v}>{x.l}</SelectItem>)}</SelectContent></Select>
          </Field>
          {t === 'interview_invitation' && <div className="grid grid-cols-2 gap-3">
            <Field label="Date" required htmlFor="em-d"><Input id="em-d" type="date" value={f.interview_date ?? ''} onChange={set('interview_date')} /></Field>
            <Field label="Time" required htmlFor="em-tm"><Input id="em-tm" type="time" value={f.interview_time ?? ''} onChange={set('interview_time')} /></Field>
            <Field label="Location or link" htmlFor="em-l"><Input id="em-l" value={f.interview_location ?? ''} onChange={set('interview_location')} /></Field>
            <Field label="Type" htmlFor="em-ty"><Input id="em-ty" value={f.interview_type ?? ''} onChange={set('interview_type')} /></Field></div>}
          {t === 'job_offer' && <div className="grid grid-cols-2 gap-3">
            <Field label="Start date" htmlFor="em-sd"><Input id="em-sd" type="date" value={f.start_date ?? ''} onChange={set('start_date')} /></Field>
            <Field label="Salary" htmlFor="em-s"><Input id="em-s" value={f.salary ?? ''} onChange={set('salary')} /></Field></div>}
          {t === 'custom' && <>
            <Field label="Subject" required htmlFor="em-su"><Input id="em-su" value={f.subject ?? ''} onChange={set('subject')} /></Field>
            <Field label="Message" required htmlFor="em-m"><Textarea id="em-m" rows={5} value={f.message ?? ''} onChange={set('message')} /></Field></>}
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void send()}>{busy ? 'Sending…' : 'Send'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function ApplicantDetail() {
  const { id } = useParams()
  const [r, setR] = useState<Resp | null>(null)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState('')
  const [rev, setRev] = useState({ l1_review: '', l2_review: '', final_decision: '' })
  const [mail, setMail] = useState(false)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    api<Resp>(`/api/app/recruitment/applicants/${id}/`).then((x) => {
      setR(x); setError(''); setNotes(x.applicant.hr_notes)
      setRev({ l1_review: x.applicant.l1_review, l2_review: x.applicant.l2_review, final_decision: x.applicant.final_decision })
    }).catch((e) => setError(msg(e)))
  }, [id])
  useEffect(load, [load])
  async function post(path: string, body: unknown, done: string) {
    setBusy(true)
    try { await api(`/api/app/recruitment/applicants/${id}/${path}/`, { method: 'POST', body }); toast.success(done); load() }
    catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const a = r?.applicant, caps = r?.caps
  return (
    <>
      <PageHeader title={a ? a.name : 'Applicant'} description={a ? [a.job && `Applied for ${a.job}`, a.email].filter(Boolean).join(' · ') : undefined}
        actions={<Button variant="outline" asChild><Link to="/recruitment/applicants">Back to list</Link></Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!a && !error && <Skeleton className="h-64 w-full" />}
      {a && r && caps && (
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="grid gap-4 xl:col-span-2">
            <Card className="grid gap-2 p-5">
              <h2 className="mb-1 text-sm font-semibold">Details</h2>
              <Line label="Status"><Badge variant={statusTone(a.status)}>{a.status_display}</Badge></Line>
              <Line label="Phone">{a.phone}</Line><Line label="Address"><span className="whitespace-pre-line">{a.address}</span></Line>
              <Line label="Current role">{[a.position, a.company].filter(Boolean).join(' at ')}</Line>
              <Line label="Experience">{a.experience} years</Line><Line label="Notice period">{a.notice_period != null ? `${a.notice_period} days` : ''}</Line>
              <Line label="Current salary">{a.current_salary ?? ''}</Line><Line label="Expected salary">{a.expected_salary ?? ''}</Line>
              <Line label="LinkedIn">{a.linkedin && <a className="text-primary hover:underline" href={a.linkedin} target="_blank" rel="noreferrer">{a.linkedin}</a>}</Line>
              <Line label="Portfolio">{a.portfolio && <a className="text-primary hover:underline" href={a.portfolio} target="_blank" rel="noreferrer">{a.portfolio}</a>}</Line>
              <Line label="Reference">{a.reference}</Line><Line label="Applied on">{fmtDate(a.applied_on)}</Line>
              <Line label="Skills">{a.skills.length ? <span className="flex flex-wrap gap-1">{a.skills.map((s) => <Badge key={s}>{s}</Badge>)}</span> : ''}</Line>
              <Line label="Documents"><span className="flex gap-3">{a.resume_url && <a className="text-primary hover:underline" href={a.resume_url} target="_blank" rel="noreferrer">Resume</a>}{a.document_url && <a className="text-primary hover:underline" href={a.document_url} target="_blank" rel="noreferrer">Other document</a>}</span></Line>
              {a.cover_letter && <Line label="Cover letter"><span className="whitespace-pre-line">{a.cover_letter}</span></Line>}
            </Card>
            {(a.education.length > 0 || a.certifications.length > 0) && (
              <Card className="grid gap-2 p-5">
                <h2 className="mb-1 text-sm font-semibold">Education &amp; certifications</h2>
                {a.education.map((e, i) => <Line key={i} label={e.type}>{[e.institution, e.field, e.percentage, e.year].filter(Boolean).join(' · ')}</Line>)}
                {a.certifications.map((c, i) => <Line key={i} label="Certification">{[c.name, c.issuer, c.year].filter(Boolean).join(' · ')}</Line>)}
              </Card>
            )}
            <Card className="grid gap-3 p-5">
              <h2 className="text-sm font-semibold">Interview reviews</h2>
              {(['l1_review', 'l2_review', 'final_decision'] as const).map((k) => (
                <Field key={k} label={k === 'l1_review' ? 'L1 interview' : k === 'l2_review' ? 'L2 interview' : 'Final decision'} htmlFor={`rv-${k}`}>
                  <Textarea id={`rv-${k}`} rows={2} disabled={!caps.manage} value={rev[k]} onChange={(e) => setRev({ ...rev, [k]: e.target.value })} /></Field>
              ))}
              {caps.manage && <div><Button size="sm" disabled={busy} onClick={() => void post('update', rev, 'Reviews saved.')}>Save reviews</Button></div>}
            </Card>
          </div>
          <div className="grid content-start gap-4">
            {caps.manage && (
              <Card className="grid gap-3 p-4">
                <Field label="Change status" htmlFor="ap-st">
                  <Select value={a.status} onValueChange={(v) => void post('update', { status: v }, 'Status updated.')}>
                    <SelectTrigger id="ap-st" aria-label="Status" disabled={busy}><SelectValue /></SelectTrigger>
                    <SelectContent>{r.statuses.filter((s) => s.value !== 'hired' || caps.induct || a.status === 'hired').map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                {caps.induct && a.status !== 'hired' && <Button variant="outline" disabled={busy} onClick={() => void post('induct', {}, 'Marked as Hired.')}>Induct (mark as Hired)</Button>}
              </Card>
            )}
            {caps.send_emails && <Button onClick={() => setMail(true)}>Send email</Button>}
            <Card className="grid gap-2 p-4">
              <Field label="HR notes" htmlFor="ap-n"><Textarea id="ap-n" rows={4} disabled={!caps.manage} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
              {caps.manage && <div><Button size="sm" disabled={busy} onClick={() => void post('update', { hr_notes: notes }, 'Notes saved.')}>Save notes</Button></div>}
            </Card>
            <Card className="grid gap-2 p-4">
              <h2 className="text-sm font-semibold">Email history</h2>
              {a.emails.length === 0 ? <p className="text-sm text-muted-foreground">No emails sent yet.</p> : a.emails.map((m, i) => (
                <div key={i} className="border-t pt-2 text-sm first:border-0 first:pt-0"><div className="flex items-center justify-between gap-2"><span className="font-medium">{m.type}</span><Badge variant={m.status === 'sent' ? 'success' : 'danger'}>{m.status}</Badge></div>
                  <div className="truncate text-xs text-muted-foreground">{m.subject}</div><div className="text-xs text-muted-foreground">{fmtDayTime(m.sent_at)}{m.sent_by ? ` · ${m.sent_by}` : ''}</div></div>
              ))}
            </Card>
          </div>
        </div>
      )}
      {mail && <EmailDialog id={Number(id)} onClose={(sent) => { setMail(false); if (sent) load() }} />}
    </>
  )
}
