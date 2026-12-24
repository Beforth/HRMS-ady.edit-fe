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

interface Row { id: number; name: string; latitude: string; longitude: string; radius: number; is_active: boolean }
interface List { rows: Row[]; settings: { geofence_enabled: boolean; live_photo_required: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function LocationDialog({ item, onClose }: { item: Row | null; onClose: (c: boolean) => void }) {
  const [f, setF] = useState({ name: item?.name ?? '', latitude: item?.latitude ?? '', longitude: item?.longitude ?? '', radius: String(item?.radius ?? 100), is_active: item?.is_active ?? true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const bind = (k: 'name' | 'latitude' | 'longitude' | 'radius') => ({ id: `gf-${k}`, value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) })
  async function save() {
    setBusy(true); setError('')
    try { await api(item ? `/api/app/geofence/${item.id}/edit/` : '/api/app/geofence/create/', { method: 'POST', body: f }); toast.success('Location saved.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit location' : 'Add location'}</DialogTitle><DialogDescription>People can mark attendance only within the range of an active location.</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Name" required htmlFor="gf-name"><Input {...bind('name')} placeholder="Plant A, Main Office" /></Field></div>
          <Field label="Latitude" required htmlFor="gf-latitude"><Input {...bind('latitude')} inputMode="decimal" placeholder="18.520400" /></Field>
          <Field label="Longitude" required htmlFor="gf-longitude"><Input {...bind('longitude')} inputMode="decimal" placeholder="73.856700" /></Field>
          <Field label="Allowed range (metres)" htmlFor="gf-radius"><Input type="number" min={1} {...bind('radius')} /></Field>
          <label className="flex items-center gap-2 pt-6 text-sm"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Active</label>
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function GeofenceFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { list, row, error, missing } = useRow<List>('/api/app/geofence/', id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="location" />
  return <LocationDialog item={row} onClose={() => nav('/settings/geofence')} />
}
