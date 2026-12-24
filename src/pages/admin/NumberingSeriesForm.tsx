import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useNavigate } from 'react-router-dom'
import { useRow } from '@/lib/useRow'
import { FormGate } from '@/components/FormGate'

interface Ch { value: string; label: string }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function Pick({ id, label, value, opts, onChange }: { id: string; label: string; value: string; opts: Ch[]; onChange: (v: string) => void }) {
  return <Field label={label} htmlFor={id}><Select value={value} onValueChange={onChange}><SelectTrigger id={id} aria-label={label}><SelectValue /></SelectTrigger>
    <SelectContent>{opts.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></Field>
}

function NewDialog({ types, resets, onClose }: { types: Ch[]; resets: Ch[]; onClose: (changed: boolean) => void }) {
  const [f, setF] = useState({ name: '', code: '', entity_type: 'generic', pattern: '', reset_counter: 'never', next_value: '1', is_active: true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true); setError('')
    try { await api('/api/app/numbering-series/create/', { method: 'POST', body: { ...f, next_value: Number(f.next_value) } }); toast.success('Numbering series created.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  const bind = (k: 'name' | 'code' | 'pattern' | 'next_value') => ({ id: `ns-${k}`, value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) })
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>New numbering series</DialogTitle><DialogDescription>Pattern example: <code>LEAD-{'{YYYY}{MM}'}-{'{0:4}'}</code></DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" required htmlFor="ns-name"><Input {...bind('name')} placeholder="Lead ID" /></Field>
          <Field label="Code" required htmlFor="ns-code" hint="Lower case, no spaces."><Input {...bind('code')} placeholder="lead_id" /></Field>
          <Pick id="ns-et" label="Used for" value={f.entity_type} opts={types} onChange={(v) => setF({ ...f, entity_type: v })} />
          <Pick id="ns-rs" label="Restart counter" value={f.reset_counter} opts={resets} onChange={(v) => setF({ ...f, reset_counter: v })} />
          <div className="sm:col-span-2"><Field label="Pattern" required htmlFor="ns-pattern"><Input {...bind('pattern')} /></Field></div>
          <Field label="Next number" htmlFor="ns-next_value"><Input type="number" min={1} {...bind('next_value')} /></Field>
          <label className="flex items-center gap-2 pt-6 text-sm"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Active</label>
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Create'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function NumberingSeriesFormPage() {
  const nav = useNavigate()
  const { list, error } = useRow<{ rows: { id: number }[]; entity_types: Ch[]; resets: Ch[] }>('/api/app/numbering-series/')
  if (!list || error) return <FormGate loading={!list} error={error} what="series" />
  return <NewDialog types={list.entity_types} resets={list.resets} onClose={() => nav('/numbering-series')} />
}
