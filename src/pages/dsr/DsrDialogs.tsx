import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'
import { TimeCheck } from './TimeCheck'
import type { DsrDetail, DsrRow } from './types'

export type DsrAction = { kind: 'approve' | 'reject' | 'delete'; id: number; name: string; date: string; expense?: boolean }

const COPY = {
  approve: { title: 'Approve DSR', verb: 'Approve', note: 'Comments (optional)', variant: 'primary' as const },
  reject: { title: 'Reject DSR', verb: 'Reject', note: 'Reason (required)', variant: 'destructive' as const },
  delete: { title: 'Delete DSR', verb: 'Delete', note: '', variant: 'destructive' as const },
}

/** Approve / reject / delete one DSR. The classic view does the work; this only asks and reports. */
export function DsrActionDialog({ action, onClose }: { action: DsrAction; onClose: (changed: boolean) => void }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const c = COPY[action.kind]
  const noun = action.expense ? 'expense report' : 'DSR'

  async function go() {
    if (action.kind === 'reject' && !note.trim()) return setError('A reason is required to reject.')
    setBusy(true)
    setError('')
    try {
      const body = action.kind === 'approve' ? { comments: note } : action.kind === 'reject' ? { rejection_reason: note } : {}
      const r = await api<{ message: string }>(`/api/app/dsr/${action.expense ? 'expense/' : ''}${action.id}/${action.kind}/`, { method: 'POST', body })
      toast.success(r.message)
      onClose(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{c.verb} {noun}</DialogTitle>
          <DialogDescription>
            {action.kind === 'delete' ? 'Delete' : c.verb} the {noun} of <b>{action.name}</b> for {fmtDate(action.date)}?
            {action.kind === 'delete' && ' This cannot be undone.'}
          </DialogDescription>
        </DialogHeader>
        {error && <Alert variant="danger" title={error} />}
        {action.kind !== 'delete' && (
          <Field label={c.note} htmlFor="dsr-note">
            <Textarea id="dsr-note" rows={3} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)} disabled={busy}>Cancel</Button>
          <Button variant={c.variant} loading={busy} onClick={() => void go()}>{c.verb}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Edit the details of one of my own pending indoor DSRs (the classic edit form: task, hours, calling details). */
export function DsrEditDialog({ row, onClose }: { row: DsrRow; onClose: (changed: boolean) => void }) {
  const [f, setF] = useState({
    task_detail: row.task_detail || row.task, hours: String(row.hours || ''), start_time: row.start_time ?? '', end_time: row.end_time ?? '', contact_person: row.contact_person, contact_number: row.contact_number,
    mail_id: row.mail_id, call_for: row.call_for, remarks: row.remarks, next_follow_up: row.next_follow_up ?? '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const on = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }))

  async function save() {
    if (!f.task_detail.trim()) return setError('Task detail cannot be empty.')
    if (!f.start_time || !f.end_time) return setError('From time and To time are both required.')
    setBusy(true); setError('')
    try {
      const r = await api<{ message: string }>(`/api/app/dsr/${row.id}/edit/`, { method: 'POST', body: f })
      toast.success(r.message)
      onClose(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    } finally { setBusy(false) }
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit DSR</DialogTitle>
          <DialogDescription>{fmtDate(row.date)} · you can edit it until it is approved or rejected.</DialogDescription>
        </DialogHeader>
        {error && <Alert variant="danger" title={error} />}
        <Field label="Task detail" htmlFor="e-task" required><Textarea id="e-task" rows={3} value={f.task_detail} onChange={on('task_detail')} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="From time" required htmlFor="e-st"><Input id="e-st" type="time" value={f.start_time} onChange={on('start_time')} /></Field>
          <Field label="To time" required htmlFor="e-et"><Input id="e-et" type="time" value={f.end_time} onChange={on('end_time')} /></Field>
          {f.start_time && f.end_time && <div className="sm:col-span-2"><TimeCheck start={f.start_time} end={f.end_time} /></div>}
          <Field label="Next follow-up" htmlFor="e-nf"><Input id="e-nf" type="date" value={f.next_follow_up} onChange={on('next_follow_up')} /></Field>
          <Field label="Contact person" htmlFor="e-cp"><Input id="e-cp" value={f.contact_person} onChange={on('contact_person')} /></Field>
          <Field label="Contact number" htmlFor="e-cn"><Input id="e-cn" value={f.contact_number} onChange={on('contact_number')} /></Field>
          <Field label="Email ID" htmlFor="e-mail"><Input id="e-mail" type="email" value={f.mail_id} onChange={on('mail_id')} /></Field>
          <Field label="Call for" htmlFor="e-cf"><Input id="e-cf" value={f.call_for} onChange={on('call_for')} /></Field>
        </div>
        <Field label="Remarks" htmlFor="e-rm"><Textarea id="e-rm" rows={2} value={f.remarks} onChange={on('remarks')} /></Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)} disabled={busy}>Cancel</Button>
          <Button loading={busy} onClick={() => void save()}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Full details and approval history of one DSR (same access rule as the classic detail popup). */
export function DsrDetailDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const [d, setD] = useState<DsrDetail | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api<DsrDetail>(`/api/app/dsr/${id}/`).then(setD).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
  }, [id])
  const line = (label: string, v: string | null) => v ? <div className="flex gap-2 text-sm"><span className="w-32 shrink-0 text-muted-foreground">{label}</span><span>{v}</span></div> : null

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{d ? `${d.dsr_type_display} DSR · ${d.date}` : 'DSR details'}</DialogTitle>
          <DialogDescription>{d ? `${d.employee_name} (${d.emp_id}) · ${d.department}` : ' '}</DialogDescription>
        </DialogHeader>
        {error && <Alert variant="danger" title={error} />}
        {!d && !error && <Skeleton className="h-40 w-full" />}
        {d && (
          <div className="grid gap-1.5">
            <p className="mb-1 font-medium">{d.task_detail}</p>
            {line('Status', d.status_display + (d.status === 'pending_approval' && d.waiting_on?.names.length ? ` · waiting for ${d.waiting_on.names.join(' / ')} (level ${d.current_level})` : ''))}
            {line('Hours', d.hours)}
            {line('Approved by', d.approved_by ? `${d.approved_by}${d.approved_at ? ` · ${d.approved_at}` : ''}` : null)}
            {line('Rejection reason', d.rejection_reason)}
            {line('Client', d.client_name)}{line('Location', d.location)}{line('Purpose', d.purpose_of_visit)}
            {line('Contact person', d.contact_person)}{line('Contact number', d.contact_number)}{line('Email', d.mail_id)}
            {line('Call for', d.call_for)}{line('Remarks', d.remarks)}{line('Next follow-up', d.next_follow_up)}
            <h4 className="mt-3 text-sm font-semibold">History</h4>
            <ol className="grid gap-2 border-l pl-4">
              {d.history.map((h, i) => (
                <li key={i} className="text-sm">
                  <div><b>{h.action}</b> by {h.actor_name} <span className="text-xs text-muted-foreground">· {h.created_at}</span></div>
                  <div className="text-xs text-muted-foreground">{h.stage_name}</div>
                  {h.comments && <div className="text-xs">{h.comments}</div>}
                </li>
              ))}
              {!d.history.length && <li className="text-sm text-muted-foreground">No history yet.</li>}
            </ol>
          </div>
        )}
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
