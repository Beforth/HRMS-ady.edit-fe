import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { ArrowLeftIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import type { ApplyForm, Flow, Requester } from './types'

const ME = '__me__'
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) }
const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }

export default function LeaveApply() {
  const navigate = useNavigate()
  const [form, setForm] = useState<ApplyForm | null>(null)
  const [loadError, setLoadError] = useState('')
  const [who, setWho] = useState(ME)
  const [requester, setRequester] = useState<Requester | null>(null)
  const [flow, setFlow] = useState<Flow | null>(null)
  const [appliedFor, setAppliedFor] = useState('full_day')
  const [leaveType, setLeaveType] = useState('PL')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api<ApplyForm>('/api/app/leave/apply-form/')
      .then((r) => { setForm(r); setRequester(r.me); setFlow(r.flow) })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Could not open the form.'))
  }, [])

  // Picking someone else (HR on behalf) reloads their approval flow.
  useEffect(() => {
    if (!form) return
    if (who === ME) { setRequester(form.me); setFlow(form.flow); return }
    let live = true
    api<{ requester: Requester; flow: Flow }>(`/api/app/leave/approval-flow/?employee=${who}`)
      .then((r) => { if (live) { setRequester(r.requester); setFlow(r.flow) } })
      .catch((e) => { if (live) setFormError(e instanceof Error ? e.message : 'Could not load the approval flow.') })
    return () => { live = false }
  }, [who, form])

  useEffect(() => { setErrors({}) }, [from, to, reason])

  const days = useMemo(() => {
    if (appliedFor === 'half_day') return '0.5 days'
    if (!from || !to) return '0 days'
    const n = Math.round((parse(to).getTime() - parse(from).getTime()) / 86400000) + 1
    return n < 1 ? 'Invalid Dates' : `${n} days`
  }, [appliedFor, from, to])
  const concept = from && parse(from) > today() ? 'Planned' : 'Unplanned'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const bad: Record<string, string> = {}
    if (!from) bad.from = 'Choose the From Date.'
    if (!to) bad.to = 'Choose the To Date.'
    if (from && to && parse(to) < parse(from)) bad.to = 'To Date cannot be earlier than From Date.'
    if (!reason.trim()) bad.reason = 'Give a reason for the leave.'
    setErrors(bad)
    if (Object.keys(bad).length) return
    setSaving(true)
    setFormError('')
    try {
      const body: Record<string, string> = { applied_for: appliedFor, leave_type: leaveType, from_date: from, to_date: to, reason: reason.trim() }
      if (who !== ME) body.employee_on_behalf = who
      const r = await api<{ message: string; id: number | null }>('/api/app/leave/apply/', { method: 'POST', body })
      toast.success(r.message)
      navigate(r.id ? `/leave/${r.id}` : '/leave')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit the leave.')
    } finally {
      setSaving(false)
    }
  }

  const back = <Button asChild variant="outline" size="sm"><Link to="/leave"><ArrowLeftIcon /> Back to Leave List</Link></Button>
  if (loadError) return <><PageHeader title="Apply for Leave" actions={back} /><Alert variant="danger" title={loadError} /></>
  if (!form) return <div className="grid gap-3"><Skeleton className="h-8 w-64" /><Skeleton className="h-96 w-full" /></div>

  return (
    <>
      <PageHeader title="Apply for Leave" description="Submit a new leave application request." actions={back} />
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <form className="grid gap-5" onSubmit={submit} noValidate>
            {formError && <Alert variant="danger" title={formError} />}
            {form.can_apply_on_behalf && (
              <Field label="Select Employee (HR on behalf of)" htmlFor="who" hint="You can submit leave on behalf of any active employee, including yourself.">
                <Select value={who} onValueChange={setWho}>
                  <SelectTrigger id="who"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ME}>Myself ({form.me.name})</SelectItem>
                    {form.employees.filter((x) => !x.is_me).map((x) => (
                      <SelectItem key={x.id} value={String(x.id)}>{x.name} ({x.email})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Duration Type *" htmlFor="applied_for">
                <Select value={appliedFor} onValueChange={setAppliedFor}>
                  <SelectTrigger id="applied_for"><SelectValue /></SelectTrigger>
                  <SelectContent>{form.choices.applied_for.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Leave Type *" htmlFor="leave_type">
                <Select value={leaveType} onValueChange={setLeaveType}>
                  <SelectTrigger id="leave_type"><SelectValue /></SelectTrigger>
                  <SelectContent>{form.choices.leave_type.map((c) => <SelectItem key={c.value} value={c.value}>{c.label} ({c.value})</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="From Date *" htmlFor="from_date" error={errors.from}>
                <Input id="from_date" type="date" value={from} onChange={(e) => { setFrom(e.target.value); if (!to || to < e.target.value) setTo(e.target.value) }} />
              </Field>
              <Field label="To Date *" htmlFor="to_date" error={errors.to}>
                <Input id="to_date" type="date" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)} />
              </Field>
            </div>
            <Field label="Concept" htmlFor="concept" hint="Set from the From Date: a future date is Planned, anything else is Unplanned.">
              <Input id="concept" value={concept} disabled readOnly />
            </Field>
            <Field label="Reason for Leave *" htmlFor="reason" error={errors.reason}>
              <Textarea id="reason" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Provide details about why you need this leave…" />
            </Field>
            <div className="flex items-center justify-between rounded-lg bg-accent px-4 py-3 text-sm">
              <span>Calculated Duration:</span><span className="font-semibold">{days}</span>
            </div>
            <div className="flex justify-end"><Button type="submit" loading={saving}>Submit Application</Button></div>
          </form>
        </Card>

        <div className="grid gap-4">
          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold">Requester Details</h2>
            <dl className="grid gap-3 text-sm">
              <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Department</dt><dd className="mt-0.5 font-medium">{requester?.department ?? 'None'}</dd></div>
              <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Primary Role</dt><dd className="mt-0.5 font-medium">{requester?.role ?? 'None'}</dd></div>
            </dl>
          </Card>
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Approval Flow</h2>
              {flow && <Badge variant="info">{flow.template_name}</Badge>}
            </div>
            {flow && flow.steps.length > 0 ? (
              <ol className="relative grid gap-5 border-l pl-5">
                {flow.steps.map((s, i) => (
                  <li key={s.level} className="relative">
                    <span className={`absolute -left-[1.65rem] top-1 size-3.5 rounded-full border-2 border-background ${i === 0 ? 'bg-primary' : 'bg-muted-foreground/40'}`} />
                    <div className={`text-[11px] font-bold uppercase tracking-wide ${i === 0 ? 'text-primary' : 'text-muted-foreground'}`}>Level {s.level} Approver</div>
                    <div className="text-sm font-semibold">{s.approvers}</div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">No approvers required (Auto-Approve).</p>
            )}
            <p className="mt-4 text-xs text-muted-foreground">The approvers are worked out from the routing rules and hierarchy when you submit.</p>
          </Card>
        </div>
      </div>
    </>
  )
}
