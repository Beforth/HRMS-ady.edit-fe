import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'
import { subTone, type Caps, type Sub } from './Submissions'
import { OutcomeBadge } from '@/components/shared'

interface Detail { submission: Sub & { selfie: string }; sections: { title: string; rows: { label: string; value: string }[] }[]; caps: Caps }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function SubmissionDetail() {
  const { id } = useParams()
  const [d, setD] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const [ask, setAsk] = useState<'approve' | 'reject' | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<Detail>(`/api/app/onboarding/submissions/${id}/`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [id])
  useEffect(load, [load])

  async function post(path: string, done: string) {
    setBusy(true)
    try { await api(`/api/app/onboarding/submissions/${id}/${path}/`, { method: 'POST', body: {} }); toast.success(done); setAsk(null); load() }
    catch (e) { toast.error(msg(e)); setAsk(null) } finally { setBusy(false) }
  }
  const s = d?.submission
  return (
    <>
      <PageHeader title={s ? `Onboarding · ${s.name}` : 'Onboarding submission'} description={s ? [s.emp_id, s.email].filter(Boolean).join(' · ') : undefined}
        actions={<Button variant="outline" asChild><Link to="/onboarding/submissions">Back to list</Link></Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <Skeleton className="h-64 w-full" />}
      {d && s && (
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="grid gap-4 xl:col-span-2">
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3 text-sm"><OutcomeBadge value={s.status} variant={subTone(s.status)} label={s.status_display} />
                <span className="text-muted-foreground">{s.submitted_at ? `Submitted ${fmtDayTime(s.submitted_at)}` : 'Not submitted yet'}</span></div>
              <div className="flex gap-2">
                {d.caps.approve && s.status === 'pending' && <><Button onClick={() => setAsk('approve')}>Approve &amp; save to profile</Button><Button variant="destructive" onClick={() => setAsk('reject')}>Reject</Button></>}
                {d.caps.approve && s.status === 'approved' && <Button variant="outline" disabled={busy} onClick={() => void post('resend-welcome', 'Welcome email queued.')}>Resend welcome email</Button>}
              </div>
            </Card>
            {d.sections.length === 0 && <Card className="p-5 text-sm text-muted-foreground">The candidate has not filled in the form yet.</Card>}
            {d.sections.map((sec) => (
              <Card key={sec.title} className="grid gap-2 p-5">
                <h2 className="mb-1 text-sm font-semibold">{sec.title}</h2>
                {sec.rows.map((r) => <div key={r.label} className="grid grid-cols-[12rem_1fr] gap-2 text-sm"><span className="text-muted-foreground">{r.label}</span><span className="whitespace-pre-line break-words">{r.value || '—'}</span></div>)}
              </Card>
            ))}
          </div>
          <div className="grid content-start gap-4">
            {s.selfie && <Card className="p-3"><img src={s.selfie} alt="Selfie" className="w-full rounded-md object-cover" /></Card>}
            {s.reviewed_by && <Card className="grid gap-1 p-4 text-sm"><span className="text-muted-foreground">Reviewed by</span><span>{s.reviewed_by}</span><span className="text-xs text-muted-foreground">{fmtDayTime(s.reviewed_at)}</span></Card>}
          </div>
        </div>
      )}
      <Dialog open={!!ask} onOpenChange={(o) => { if (!o && !busy) setAsk(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{ask === 'approve' ? 'Approve this submission?' : 'Reject this submission?'}</DialogTitle>
            <DialogDescription>{ask === 'approve' ? 'The details are saved to the employee profile (a new employee is created if needed) and a welcome email is sent.' : 'The candidate is not told automatically.'}</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setAsk(null)}>Cancel</Button>
            <Button variant={ask === 'reject' ? 'destructive' : 'primary'} disabled={busy} onClick={() => void post(ask!, ask === 'approve' ? 'Approved and saved to the profile.' : 'Submission rejected.')}>{busy ? 'Working…' : ask === 'approve' ? 'Approve' : 'Reject'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
