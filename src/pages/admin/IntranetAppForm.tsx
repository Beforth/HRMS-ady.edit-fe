import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { FileInput } from '@/components/shared'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useRow } from '@/lib/useRow'
import { FormGate } from '@/components/FormGate'

interface App { id: number; name: string; url: string; description: string; icon: string; color: string; is_active: boolean }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function AppDialog({ item, onClose }: { item: App | null; onClose: (c: boolean) => void }) {
  const [f, setF] = useState({ name: item?.name ?? '', url: item?.url ?? '', description: item?.description ?? '', icon_background_color: item?.color ?? '#3B82F6' })
  const [icon, setIcon] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true); setError('')
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => fd.append(k, v))
    if (icon) fd.append('icon', icon)
    try { await api(item ? `/api/app/intranet-apps/${item.id}/edit/` : '/api/app/intranet-apps/create/', { method: 'POST', form: fd }); toast.success('App saved.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit app' : 'Add app'}</DialogTitle><DialogDescription>Shown in the Intranet App launcher.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          <Field label="Name" required htmlFor="ia-n"><Input id="ia-n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Link" required htmlFor="ia-u"><Input id="ia-u" type="url" placeholder="https://apps.example.com/payroll" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
          <Field label="Description" htmlFor="ia-d"><Textarea id="ia-d" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Icon colour" htmlFor="ia-c"><Input id="ia-c" type="color" value={f.icon_background_color} onChange={(e) => setF({ ...f, icon_background_color: e.target.value })} /></Field>
            <Field label="Icon image" hint={item?.icon ? 'Leave empty to keep the current one.' : 'Optional.'} htmlFor="ia-i"><FileInput id="ia-i" accept="image/*" maxMB={2} file={icon} onFile={setIcon} /></Field>
          </div>
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function IntranetAppFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { list, row, error, missing } = useRow<{ rows: App[] }>(`/api/app/intranet-apps/${id ? `?id=${id}` : ''}`, id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="app" />
  return <AppDialog item={row} onClose={() => nav('/intranet-apps')} />
}
