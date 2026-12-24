import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useRow } from '@/lib/useRow'
import { FormGate } from '@/components/FormGate'

interface Row { id: number; name: string; ssid: string; bssid: string; is_active: boolean }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function NetworkDialog({ item, onClose }: { item: Row | null; onClose: (c: boolean) => void }) {
  const [f, setF] = useState({ name: item?.name ?? '', ssid: item?.ssid ?? '', bssid: item?.bssid ?? '', is_active: item?.is_active ?? true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const bind = (k: 'name' | 'ssid' | 'bssid') => ({ id: `wf-${k}`, value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) })
  async function save() {
    setBusy(true); setError('')
    try { await api(item ? `/api/app/wifi-networks/${item.id}/edit/` : '/api/app/wifi-networks/create/', { method: 'POST', body: f }); toast.success('Network saved.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit network' : 'Add network'}</DialogTitle><DialogDescription>An office WiFi network that is allowed to reach the servers.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          <Field label="Name" required htmlFor="wf-name"><Input {...bind('name')} placeholder="Head Office WiFi" /></Field>
          <Field label="Network name (SSID)" required htmlFor="wf-ssid"><Input {...bind('ssid')} /></Field>
          <Field label="Access point address (BSSID)" htmlFor="wf-bssid" hint="Optional. Format AA:BB:CC:DD:EE:FF."><Input {...bind('bssid')} placeholder="AA:BB:CC:DD:EE:FF" /></Field>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Active</label>
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function WifiFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { list, row, error, missing } = useRow<{ rows: Row[] }>('/api/app/wifi-networks/', id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="network" />
  return <NetworkDialog item={row} onClose={() => nav('/settings/wifi')} />
}
