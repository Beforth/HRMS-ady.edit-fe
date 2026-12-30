import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { FormGate } from '@/components/FormGate'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CopyIcon } from '@/components/ui/icons'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { useRow } from '@/lib/useRow'
import type { Webhook } from './Webhooks'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

/** The full secret with a Copy button. The server never sends it again, so this is the only time it can be read. */
export function SecretOnce({ secret, app }: { secret: string; app: string }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(secret); toast.success('Secret copied.') } catch { toast.error('Could not copy. Select the text and copy it yourself.') }
  }
  return (
    <div className="grid min-w-0 gap-3">
      <Alert variant="warning" title="Copy it now, you won't see it again">Paste it into the settings of {app}. If you lose it, make a new one.</Alert>
      <div className="flex gap-2">
        <Input readOnly value={secret} aria-label="Secret" className="min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
        <Button onClick={() => void copy()}><CopyIcon /> Copy</Button>
      </div>
    </div>
  )
}

function Form({ item }: { item: Webhook | null }) {
  const nav = useNavigate()
  const [f, setF] = useState({ name: item?.name ?? '', url: item?.url ?? '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [secret, setSecret] = useState('')
  const back = () => nav('/webhooks')
  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const r = await api<{ secret?: string }>(item ? `/api/app/webhooks/${item.id}/edit/` : '/api/app/webhooks/create/', { method: 'POST', body: f })
      if (r.secret) { setSecret(r.secret); setBusy(false) } else { toast.success('App saved.'); back() }
    } catch (err) { setError(msg(err)); setBusy(false) }
  }
  if (secret) return (
    <Dialog><DialogContent>
      <DialogHeader><DialogTitle>{f.name} was added</DialogTitle><DialogDescription>This secret proves to {f.name} that a message really comes from HRMS.</DialogDescription></DialogHeader>
      <SecretOnce secret={secret} app={f.name} />
      <DialogFooter><Button variant="outline" onClick={back}>I have copied it</Button></DialogFooter>
    </DialogContent></Dialog>
  )
  return (
    <form onSubmit={(e) => void save(e)}>
      <Dialog><DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit app' : 'Add app'}</DialogTitle><DialogDescription>HRMS sends a message to this address when an employee becomes inactive or active again.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          <Field label="Name" required htmlFor="wh-n"><Input id="wh-n" placeholder="Marketing" maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Address" required htmlFor="wh-u" hint="The full address the app gives you. It must start with https://"><Input id="wh-u" inputMode="url" autoComplete="off" placeholder="https://api.example.com/api/hrms/employee-status" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={back}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent></Dialog>
    </form>
  )
}

export default function WebhookFormPage() {
  const { id } = useParams()
  const { list, row, error, missing } = useRow<{ rows: Webhook[] }>('/api/app/webhooks/', id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="app" />
  return <Form item={row} />
}
