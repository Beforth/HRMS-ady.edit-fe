import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'

/** Emails each selected person the onboarding form link. The date is optional: when set, leave counting starts from it. */
export default function SendOnboarding({ ids, names, onClose }: { ids: number[]; names: string[]; onClose: (sent: boolean) => void }) {
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    setBusy(true); setError('')
    try { const r = await api<{ message: string }>('/api/app/employees/send-onboarding/', { method: 'POST', body: { ids, leaves_applicable_from: date } }); toast.success(r.message); onClose(true) }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not send.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Send onboarding form?</DialogTitle><DialogDescription>Each person gets an email with a link to fill in their details.</DialogDescription></DialogHeader>
        {names.length > 0 && <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-sm">{names.map((n, i) => <li key={i}>{n}</li>)}</ul>}
        <Field label="Leaves apply from" htmlFor="ob-from" hint="Optional. Leave blank to keep the current date."><Input id="ob-from" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void go()}>{busy ? 'Sending…' : 'Send'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
