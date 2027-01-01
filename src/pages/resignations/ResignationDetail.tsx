import { ApprovalStatus, type Waiting } from '@/components/shared/WaitingOn'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { fmtDate, fmtDayTime } from '@/lib/format'
import { ResignationDialog, type Target } from './ResignationDialogs'
import { statusTone, type Actions } from './Resignations'
import { OutcomeBadge } from '@/components/shared'

interface Detail {
  id: number; employee: { id: number; name: string; designation: string; department: string; email: string; picture: string }
  waiting_on?: Waiting | null; approvals?: string[]; status: string; status_display: string; resignation_date: string; last_working_day: string; notice_period_days: number; days_remaining: number; reason: string
  approver: string; approval_date: string; approval_notes: string; created_at: string
  exit_interview: { date: string; conducted: boolean; notes: string }
  handover: { completed: boolean; to: string; notes: string; date: string }
  actions: Actions
}

const Line = ({ label, children }: { label: string; children?: React.ReactNode }) => (
  <div className="grid grid-cols-[10rem_1fr] gap-2 text-sm"><span className="text-muted-foreground">{label}</span><span>{children || '—'}</span></div>
)

export default function ResignationDetail() {
  const { id } = useParams()
  const [d, setD] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const [target, setTarget] = useState<Target | null>(null)
  const load = useCallback(() => { api<Detail>(`/api/app/resignations/${id}/`).then((r) => { setD(r); setError('') }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [id])
  useEffect(load, [load])
  const a = d?.actions
  const act = (kind: Target['kind']) => d && setTarget({ id: d.id, name: d.employee.name, kind })
  return (
    <>
      <PageHeader title={d ? `Resignation · ${d.employee.name}` : 'Resignation'} description={d ? `${d.employee.designation}${d.employee.department ? ' · ' + d.employee.department : ''}` : undefined}
        actions={<Button variant="outline" asChild><Link to="/resignations">Back to list</Link></Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <Skeleton className="h-64 w-full" />}
      {d && (
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="grid gap-4 xl:col-span-2">
            <Card className="grid gap-2 p-5">
              <h2 className="mb-1 text-sm font-semibold">Resignation</h2>
              <Line label="Status"><ApprovalStatus status={d.status} on={d.waiting_on} approvals={d.approvals}><OutcomeBadge value={d.status} variant={statusTone(d.status)} label={d.status_display} /></ApprovalStatus></Line>
              <Line label="Resigned on">{fmtDate(d.resignation_date)}</Line>
              <Line label="Last working day">{fmtDate(d.last_working_day)}</Line>
              <Line label="Notice period">{d.notice_period_days} days{d.status === 'approved' || d.status === 'pending' ? ` · ${d.days_remaining} days left` : ''}</Line>
              <Line label="Reason"><span className="whitespace-pre-line">{d.reason}</span></Line>
              {d.approval_date && <Line label={d.status === 'rejected' ? 'Rejected by' : 'Decided by'}>{d.approver || 'Administrator'} · {fmtDayTime(d.approval_date)}</Line>}
              {d.approval_notes && <Line label="Decision notes">{d.approval_notes}</Line>}
            </Card>
            {d.status === 'approved' && (
              <>
                <Card className="grid gap-2 p-5">
                  <div className="mb-1 flex items-center justify-between"><h2 className="text-sm font-semibold">Exit interview</h2>
                    {a?.schedule_interview && <Button size="sm" onClick={() => act('interview')}>Schedule</Button>}</div>
                  {d.exit_interview.date ? <><Line label="Scheduled for">{fmtDayTime(d.exit_interview.date)}</Line><Line label="Conducted">{d.exit_interview.conducted ? 'Yes' : 'Not yet'}</Line>{d.exit_interview.notes && <Line label="Notes">{d.exit_interview.notes}</Line>}</>
                    : <p className="text-sm text-muted-foreground">No exit interview scheduled yet.</p>}
                </Card>
                <Card className="grid gap-2 p-5">
                  <div className="mb-1 flex items-center justify-between"><h2 className="text-sm font-semibold">Handover</h2>
                    {a?.handover && <Button size="sm" onClick={() => act('handover')}>Complete handover</Button>}</div>
                  {d.handover.completed ? <><Line label="Handed over to">{d.handover.to}</Line><Line label="Done on">{fmtDayTime(d.handover.date)}</Line>{d.handover.notes && <Line label="Notes"><span className="whitespace-pre-line">{d.handover.notes}</span></Line>}</>
                    : <p className="text-sm text-muted-foreground">Handover is not completed yet.</p>}
                </Card>
              </>
            )}
          </div>
          <div className="grid content-start gap-4">
            <Card className="grid gap-2 p-5">
              <h2 className="mb-1 text-sm font-semibold">Employee</h2>
              <div className="flex items-center gap-3">
                {d.employee.picture ? <img src={d.employee.picture} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="grid h-12 w-12 place-items-center rounded-full bg-muted font-semibold">{d.employee.name[0]}</div>}
                <div><div className="font-medium">{d.employee.name}</div><div className="text-xs text-muted-foreground">{d.employee.email}</div></div>
              </div>
            </Card>
            {(a?.approve || a?.reject) && (
              <Card className="grid gap-2 p-5">
                <h2 className="mb-1 text-sm font-semibold">Decision</h2>
                {a.approve && <Button onClick={() => act('approve')}>Approve</Button>}
                {a.reject && <Button variant="destructive" onClick={() => act('reject')}>Reject</Button>}
              </Card>
            )}
          </div>
        </div>
      )}
      {target && <ResignationDialog target={target} onClose={(c) => { setTarget(null); if (c) load() }} />}
    </>
  )
}
