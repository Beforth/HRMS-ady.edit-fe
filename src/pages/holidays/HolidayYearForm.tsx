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

interface Year { id: number; year: number; is_active: boolean; holidays: number }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function YearDialog({ item, onClose }: { item: Year | null; onClose: (changed: boolean) => void }) {
  const [year, setYear] = useState(item ? String(item.year) : String(new Date().getFullYear()))
  const [active, setActive] = useState(item?.is_active ?? false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true); setError('')
    try { await api(item ? `/api/app/holidays/years/${item.id}/edit/` : '/api/app/holidays/years/create/', { method: 'POST', body: { year, is_active: active } }); toast.success('Holiday year saved.'); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{item ? 'Edit holiday year' : 'Add holiday year'}</DialogTitle><DialogDescription>Only one year can be active. Making this one active turns the others off.</DialogDescription></DialogHeader>
        <Field label="Year" required htmlFor="hy-y"><Input id="hy-y" type="number" value={year} onChange={(e) => setYear(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={active} onCheckedChange={(v) => setActive(v === true)} /> Active year</label>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function HolidayYearFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { list, row, error, missing } = useRow<{ rows: Year[] }>('/api/app/holidays/years/', id)
  if (!list || error || missing) return <FormGate loading={!list} error={error} missing={missing} what="holiday year" />
  return <YearDialog item={row} onClose={() => nav('/holidays/years')} />
}
