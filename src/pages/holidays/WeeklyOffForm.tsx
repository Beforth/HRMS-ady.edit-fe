import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useRow } from '@/lib/useRow'
import { FormGate } from '@/components/FormGate'

interface Off { id: number; day: string; day_display: string; is_active: boolean }
interface List { rows: Off[]; days: { value: string; label: string }[]; caps: { weekly_offs: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function OffDialog({ item, days, taken, onClose }: { item: Off | null; days: List['days']; taken: string[]; onClose: (changed: boolean) => void }) {
  const free = days.filter((d) => d.value === item?.day || !taken.includes(d.value))
  const [day, setDay] = useState(item?.day ?? free[0]?.value ?? '')
  const [active, setActive] = useState(item?.is_active ?? true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true); setError('')
    try { await api(item ? `/api/app/holidays/weekly-offs/${item.id}/edit/` : '/api/app/holidays/weekly-offs/create/', { method: 'POST', body: { day, is_active: active } }); toast.success('Weekly off saved.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit weekly off' : 'Add weekly off'}</DialogTitle><DialogDescription>A day of the week the office is closed.</DialogDescription></DialogHeader>
        <Field label="Day" htmlFor="wo-d"><Select value={day} onValueChange={setDay}><SelectTrigger id="wo-d" aria-label="Day"><SelectValue /></SelectTrigger>
          <SelectContent>{free.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select></Field>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} /> Active</label>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy || !day} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function WeeklyOffFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { list, row, error, missing } = useRow<List>('/api/app/holidays/weekly-offs/', id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="weekly off" />
  return <OffDialog item={row} days={list.days} taken={list.rows.map((r) => r.day)} onClose={() => nav('/holidays/weekly-offs')} />
}
