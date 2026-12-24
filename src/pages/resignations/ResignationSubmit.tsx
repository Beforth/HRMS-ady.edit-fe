import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface State {
  notice_period_days: number; can_submit_own: boolean; can_submit_for_others: boolean; me: { id: number; name: string } | null
  active: { id: number; status_display: string; last_working_day: string } | null; employees: { id: number; name: string }[]
}
const SELF = '__me__'

export default function ResignationSubmit() {
  const nav = useNavigate()
  const [s, setS] = useState<State | null>(null)
  const [error, setError] = useState('')
  const [who, setWho] = useState(SELF)
  const [reason, setReason] = useState('')
  const [days, setDays] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  useEffect(() => { api<State>('/api/app/resignations/submit/').then((r) => { setS(r); setDays(String(r.notice_period_days)); if (!r.can_submit_own) setWho('') }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])

  const forOther = who !== SELF && who !== ''
  const blocked = s && !forOther && s.active
  const last = days && /^\d+$/.test(days) ? new Date(Date.now() + Number(days) * 86400000).toISOString().slice(0, 10) : ''

  async function submit() {
    setFormError('')
    if (!who) return setFormError('Select an employee.')
    if (!reason.trim()) return setFormError('Please give a reason for resigning.')
    setBusy(true)
    try {
      const r = await api<{ message: string }>('/api/app/resignations/submit/', { method: 'POST', body: { reason, notice_period_days: days === '' ? null : Number(days), ...(forOther ? { employee_id: Number(who) } : {}) } })
      toast.success(r.message); nav('/resignations')
    } catch (e) { setFormError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Submit Resignation" description="Your manager and HR are told straight away. Your status changes to On Notice Period." />
      {error && <Alert variant="danger" title={error} />}
      {!s && !error && <Skeleton className="h-64 w-full" />}
      {s && (
        <Card className="grid gap-4 p-5">
          {s.can_submit_for_others && (
            <Field label="Employee" required htmlFor="rsub-who">
              <Select value={who} onValueChange={setWho}>
                <SelectTrigger id="rsub-who" aria-label="Employee"><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>{s.can_submit_own && <SelectItem value={SELF}>Myself{s.me ? ` (${s.me.name})` : ''}</SelectItem>}{s.employees.map((e) => <SelectItem key={e.id} value={String(e.id)}>{e.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          )}
          {blocked && <Alert variant="warning" title={`You already have an active resignation (${s.active!.status_display}${s.active!.last_working_day ? ', last working day ' + fmtDate(s.active!.last_working_day) : ''}).`} />}
          <Field label="Reason" required htmlFor="rsub-reason"><Textarea id="rsub-reason" rows={5} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <Field label="Notice period (days)" htmlFor="rsub-days" hint={last ? `Last working day would be ${fmtDate(last)}.` : undefined}><Input id="rsub-days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} className="w-32" /></Field>
          {formError && <Alert variant="danger" title={formError} />}
          <div className="flex gap-2"><Button disabled={busy || !!blocked || (!s.can_submit_own && !forOther)} onClick={() => void submit()}>{busy ? 'Submitting…' : 'Submit resignation'}</Button><Button variant="outline" asChild><Link to="/resignations">Cancel</Link></Button></div>
        </Card>
      )}
    </>
  )
}
