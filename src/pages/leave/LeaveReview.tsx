import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { ArrowLeftIcon, CheckIcon, XIcon } from '@/components/ui/icons'
import { api, ApiError } from '@/lib/api'
import { fmtDate, fmtDayTime } from '@/lib/format'
import { StatusBadge } from './StatusBadge'
import type { LeaveDetail as Detail } from './types'

const dot = (action: string) =>
  action === 'Submitted' ? 'bg-primary' : action === 'Approved' ? 'bg-success' : action === 'Rejected' || action === 'Cancelled' ? 'bg-destructive' : 'bg-muted-foreground'

const Item = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className="mt-0.5 text-sm font-medium">{children}</div>
  </div>
)

/** The review of one leave request: details, approve / reject, cancel, history. The full page and the side panel on the list both use it.
 *  `onDone` runs after a successful approve, reject or cancel (the page goes back to the list, the panel moves to the next row). */
export default function LeaveReview({ id, panel = false, onDone }: { id: string | number; panel?: boolean; onDone: (kind: 'approve' | 'reject' | 'cancel') => void }) {
  const [req, setReq] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'' | 'approve' | 'reject' | 'cancel'>('')
  const [approveNote, setApproveNote] = useState('')
  const [override, setOverride] = useState('')
  const [rejectNote, setRejectNote] = useState('')
  const [cancelNote, setCancelNote] = useState('')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(() => {
    api<{ request: Detail }>(`/api/app/leave/${id}/`)
      .then((r) => { setReq(r.request); setError('') })
      .catch((e) => setError(e instanceof ApiError || e instanceof Error ? e.message : 'Could not load this request.'))
  }, [id])
  useEffect(load, [load])

  async function act(kind: 'approve' | 'reject' | 'cancel', body: Record<string, string>) {
    setBusy(kind)
    setFormError('')
    try {
      const r = await api<{ message: string }>(`/api/app/leave/${id}/${kind}/`, { method: 'POST', body })
      toast.success(r.message)
      onDone(kind)
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Something went wrong.')
      setCancelOpen(false)
    } finally {
      setBusy('')
    }
  }

  const back = (
    <Button asChild variant="outline" size="sm"><Link to="/leave"><ArrowLeftIcon /> Back to Leave List</Link></Button>
  )

  if (error) {
    return (
      <>
        {!panel && <PageHeader title="Leave Request Details" actions={back} />}
        <Alert variant="danger" title={error} />
      </>
    )
  }
  if (!req) return <div className="grid gap-3"><Skeleton className="h-8 w-64" /><Skeleton className="h-64 w-full" /></div>

  const pending = req.status.value.startsWith('pending')
  return (
    <>
      {!panel && (
        <PageHeader
          title="Leave Request Details"
          description={`Review status and audit log of leave request #${req.id}`}
          actions={<>{back}{req.can_cancel && <Button variant="destructive" size="sm" onClick={() => setCancelOpen(true)}>Cancel Request</Button>}</>}
        />
      )}
      {formError && <Alert variant="danger" title={formError} className="mb-4" />}

      <div className={panel ? 'grid gap-4' : 'grid gap-4 xl:grid-cols-3'}>
        <div className={panel ? 'grid content-start gap-4' : 'grid content-start gap-4 xl:col-span-2'}>
          <Card className={panel ? 'p-4' : 'p-5'}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-4">
              <div>
                <h2 className="text-lg font-semibold">{req.employee.name}</h2>
                <p className="text-xs text-muted-foreground">{req.employee.email}</p>
              </div>
              <StatusBadge row={req} />
            </div>
            <div className={panel ? 'grid grid-cols-2 gap-4' : 'grid gap-4 sm:grid-cols-2'}>
              <Item label="Leave Type">{req.leave_type.label} ({req.concept})</Item>
              <Item label="Duration">{req.days} days ({req.applied_for.label})</Item>
              <Item label="From Date">{fmtDate(req.from_date)}</Item>
              <Item label="To Date">{fmtDate(req.to_date)}</Item>
            </div>
            <div className="mt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Reason</div>
              <p className="mt-1 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{req.reason}</p>
            </div>
            {req.current_approver && (
              <p className="mt-4 rounded-lg bg-accent px-3 py-2 text-[13px] text-accent-foreground">
                <span className="font-semibold">Current Pending Level:</span> Level {req.current_level} - {req.waiting_on?.names.join(' / ') || req.current_approver}
              </p>
            )}
          </Card>

          {req.can_review && pending && (
            <Card className={panel ? 'p-4' : 'p-5'}>
              <h3 className="mb-4 text-base font-semibold">Approval Actions</h3>
              <div className={panel ? 'grid gap-6' : 'grid gap-6 md:grid-cols-2'}>
                <form
                  className="grid content-start gap-3"
                  onSubmit={(e) => { e.preventDefault(); void act('approve', { comments: approveNote, sanctioned_days_override: override }) }}
                >
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold text-success"><CheckIcon className="size-4" /> Approve Request</h4>
                  <Field label="Approval Comments (Optional)" htmlFor="approve-note">
                    <Textarea id="approve-note" rows={2} value={approveNote} onChange={(e) => setApproveNote(e.target.value)} placeholder="Provide any comments…" />
                  </Field>
                  <Field label="Sanctioned Days Override (Optional)" htmlFor="override" hint="Fill this to change the number of days that were asked for.">
                    <Input id="override" type="number" step="0.5" min="0" value={override} onChange={(e) => setOverride(e.target.value)} placeholder={req.days} />
                  </Field>
                  <Button type="submit" loading={busy === 'approve'} disabled={!!busy}>Approve &amp; Advance</Button>
                </form>
                <form
                  className="grid content-start gap-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!rejectNote.trim()) { setFormError('Rejection comments are mandatory.'); return }
                    void act('reject', { comments: rejectNote })
                  }}
                >
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold text-destructive"><XIcon className="size-4" /> Reject Request</h4>
                  <Field label="Rejection Reason (Mandatory) *" htmlFor="reject-note">
                    <Textarea id="reject-note" rows={3} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Provide rejection reason…" />
                  </Field>
                  <Button type="submit" variant="destructive" loading={busy === 'reject'} disabled={!!busy}>Reject Leave</Button>
                </form>
              </div>
            </Card>
          )}
        </div>

        {panel && req.can_cancel && <Button variant="outline" size="sm" className="justify-self-start text-destructive" onClick={() => setCancelOpen(true)}>Cancel this request</Button>}
        <Card className={panel ? 'content-start p-4' : 'content-start p-5'}>
          <h3 className="mb-4 border-b pb-2 text-base font-semibold">Audit Trail Log</h3>
          {req.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No history log entries found.</p>
          ) : (
            <ol className="relative grid gap-5 border-l pl-4 text-sm">
              {req.history.map((h, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[1.4rem] top-1.5 size-3 rounded-full border-2 border-background ${dot(h.action)}`} />
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-semibold">{h.action}</span>
                    <span className="text-[10px] text-muted-foreground">{fmtDayTime(h.timestamp)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">By: <span className="font-medium text-foreground">{h.actor_name}</span></p>
                  <p className="text-xs text-muted-foreground">Stage: <span className="font-medium text-foreground">{h.stage_name}</span></p>
                  {h.comments && <p className="mt-1.5 rounded bg-muted p-2 text-xs">“{h.comments}”</p>}
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Leave Request</DialogTitle>
            <DialogDescription>Are you sure you want to cancel this leave request? This cannot be undone.</DialogDescription>
          </DialogHeader>
          <Field label="Cancellation Comments (Optional)" htmlFor="cancel-note">
            <Textarea id="cancel-note" rows={2} value={cancelNote} onChange={(e) => setCancelNote(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>Keep Request</Button>
            <Button variant="destructive" loading={busy === 'cancel'} onClick={() => void act('cancel', { comments: cancelNote })}>Yes, Cancel Request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
