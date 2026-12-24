import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'

export type Kind = 'approve' | 'reject' | 'interview' | 'handover'
export interface Target { id: number; name: string; kind: Kind }

interface Choices { handover_choices: { id: number; name: string }[] }

/** One dialog for the four things you can do to a resignation. `onClose(true)` = something changed. */
export function ResignationDialog({ target, onClose }: { target: Target; onClose: (changed: boolean) => void }) {
  const { id, name, kind } = target
  const [reason, setReason] = useState('')
  const [when, setWhen] = useState('')
  const [to, setTo] = useState('')
  const [notes, setNotes] = useState('')
  const [choices, setChoices] = useState<Choices['handover_choices'] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (kind === 'handover') api<Choices>(`/api/app/resignations/${id}/`).then((r) => setChoices(r.handover_choices)).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
  }, [id, kind])

  const title = { approve: 'Approve resignation?', reject: 'Reject resignation?', interview: 'Schedule exit interview', handover: 'Complete handover' }[kind]
  const text = {
    approve: `${name} will be told their resignation is approved and will be deactivated on their last working day.`,
    reject: `${name} will be told their resignation was rejected.`,
    interview: `${name} will get an email invitation.`,
    handover: `Record who ${name}'s work was handed to.`,
  }[kind]

  async function go() {
    setError('')
    if (kind === 'reject' && !reason.trim()) return setError('Please give a reason for rejecting.')
    if (kind === 'interview' && !when) return setError('Choose a date and time.')
    if (kind === 'handover' && !to) return setError('Select an employee for the handover.')
    const path = { approve: 'approve', reject: 'reject', interview: 'schedule-interview', handover: 'handover' }[kind]
    const body = { approve: {}, reject: { reason }, interview: { interview_date: when }, handover: { handover_to: Number(to), handover_notes: notes } }[kind]
    setBusy(true)
    try {
      const r = await api<{ message: string }>(`/api/app/resignations/${id}/${path}/`, { method: 'POST', body })
      toast.success(r.message); onClose(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
        {kind === 'reject' && <Field label="Reason" required htmlFor="rd-reason"><Textarea id="rd-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
        {kind === 'interview' && <Field label="Date and time" required htmlFor="rd-when"><Input id="rd-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>}
        {kind === 'handover' && (choices === null && !error ? <Skeleton className="h-24 w-full" /> : (
          <>
            <Field label="Handed over to" required htmlFor="rd-to">
              <Select value={to} onValueChange={setTo}>
                <SelectTrigger id="rd-to" aria-label="Handed over to"><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>{(choices ?? []).map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Notes" htmlFor="rd-notes"><Textarea id="rd-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Responsibilities transferred…" /></Field>
          </>
        ))}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button>
          <Button variant={kind === 'reject' ? 'destructive' : 'primary'} disabled={busy || (kind === 'handover' && choices === null)} onClick={() => void go()}>{busy ? 'Saving…' : title.replace('?', '')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
