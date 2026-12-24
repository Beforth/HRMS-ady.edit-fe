import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useRow } from '@/lib/useRow'
import { FormGate } from '@/components/FormGate'

interface Server { id: number; name: string; host: string; protocol: string; protocol_display: string; description: string; is_active: boolean; users: number }
interface List { rows: Server[]; page: number; page_count: number; total: number; protocols: { value: string; label: string }[]; caps: { manage: boolean; assign: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function ServerDialog({ item, protocols, onClose }: { item: Server | null; protocols: List['protocols']; onClose: (c: boolean) => void }) {
  const [f, setF] = useState({ name: item?.name ?? '', address: item?.host ?? '', protocol: item?.protocol ?? 'rdp', description: item?.description ?? '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true); setError('')
    try { await api(item ? `/api/app/servers/${item.id}/edit/` : '/api/app/servers/create/', { method: 'POST', body: f }); toast.success('Server saved.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit server' : 'Add server'}</DialogTitle><DialogDescription>Address only. No passwords are stored; people sign in on the server itself.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          <Field label="Name" required htmlFor="sv-n"><Input id="sv-n" placeholder="Accounts RDP" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Server address" required htmlFor="sv-a" hint="Hostname or IP only. No port."><Input id="sv-a" placeholder="rdp-128.example.com or 192.168.1.102" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
          <Field label="Protocol" htmlFor="sv-p"><Select value={f.protocol} onValueChange={(v) => setF({ ...f, protocol: v })}><SelectTrigger id="sv-p" aria-label="Protocol"><SelectValue /></SelectTrigger>
            <SelectContent>{protocols.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Description" htmlFor="sv-d"><Textarea id="sv-d" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function ServerFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { list, row, error, missing } = useRow<List>(`/api/app/servers/${id ? `?id=${id}` : ''}`, id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="server" />
  return <ServerDialog item={row} protocols={list.protocols} onClose={() => nav('/servers')} />
}
