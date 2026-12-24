import { useState } from 'react'
import { useSearchParams, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useRow } from '@/lib/useRow'
import { FormGate } from '@/components/FormGate'

interface Holiday { id: number; name: string; date: string; weekday: string; type: string; type_display: string; description: string; is_active: boolean }
interface Year { id: number; year: number; is_active: boolean }
interface List { year: Year | null; years: Year[]; rows: Holiday[]; types: { value: string; label: string }[]; caps: { manage: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function HolidayDialog({ yearId, item, types, onClose }: { yearId: number; item: Holiday | null; types: List['types']; onClose: (changed: boolean) => void }) {
  const [f, setF] = useState({ name: item?.name ?? '', date: item?.date ?? '', holiday_type: item?.type ?? 'national', description: item?.description ?? '', is_active: item?.is_active ?? true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    if (!f.name.trim() || !f.date) return setError('Name and date are required.')
    setBusy(true); setError('')
    try { await api(item ? `/api/app/holidays/${item.id}/edit/` : '/api/app/holidays/create/', { method: 'POST', body: { ...f, year_id: yearId } }); toast.success('Holiday saved.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit holiday' : 'Add holiday'}</DialogTitle><DialogDescription>One holiday per date in a year.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          <Field label="Name" required htmlFor="hd-n"><Input id="hd-n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date" required htmlFor="hd-d"><Input id="hd-d" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Type" htmlFor="hd-t"><Select value={f.holiday_type} onValueChange={(v) => setF({ ...f, holiday_type: v })}><SelectTrigger id="hd-t" aria-label="Type"><SelectValue /></SelectTrigger>
              <SelectContent>{types.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent></Select></Field>
          </div>
          <Field label="Description" htmlFor="hd-ds"><Textarea id="hd-ds" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Active</label>
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function HolidayFormPage() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const { list, row, error, missing } = useRow<List>(`/api/app/holidays/?year=${sp.get('year') ?? ''}`, id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="holiday" />
  if (!list.year) return <Alert variant="danger" title="Add a holiday year first." />
  const year = list.year
  return <HolidayDialog yearId={year.id} item={row} types={list.types} onClose={() => nav(`/holidays?year=${year.id}`)} />
}
