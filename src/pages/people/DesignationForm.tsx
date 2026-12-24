import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useNavigate, useParams } from 'react-router-dom'

interface FormData_ { departments: { id: number; name: string }[]; designation: { id: number; title: string; description: string; department: string } | null }
const NONE = '__none__'

function EditDialog({ id, onClose }: { id: number | null; onClose: (changed: boolean) => void }) {
  const [form, setForm] = useState<FormData_ | null>(null)
  const [v, setV] = useState({ title: '', description: '', department: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api<FormData_>(id ? `/api/app/designations/${id}/form/` : '/api/app/designations/form/')
      .then((r) => { setForm(r); if (r.designation) setV({ title: r.designation.title, description: r.designation.description, department: r.designation.department }) })
      .catch((e) => setError(e.message))
  }, [id])
  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!v.title.trim()) { setError('Designation title is required.'); return }
    setBusy(true); setError('')
    try {
      await api(id ? `/api/app/designations/${id}/edit/` : '/api/app/designations/create/', { method: 'POST', body: v })
      toast.success(id ? 'Designation updated.' : 'Designation created.')
      onClose(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{id ? 'Edit designation' : 'Add designation'}</DialogTitle><DialogDescription>The job title shown on an employee.</DialogDescription></DialogHeader>
        {!form && !error ? <Skeleton className="h-40 w-full" /> : (
          <form id="desig-form" onSubmit={save} className="grid gap-4">
            <Field label="Title" htmlFor="desig-title" required><Input id="desig-title" maxLength={100} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} autoFocus /></Field>
            <Field label="Department" htmlFor="desig-dept" hint="Optional.">
              <Select value={v.department || NONE} onValueChange={(x) => setV({ ...v, department: x === NONE ? '' : x })}>
                <SelectTrigger id="desig-dept"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value={NONE}>No department</SelectItem>{(form?.departments ?? []).map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Description" htmlFor="desig-desc"><Textarea id="desig-desc" rows={3} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
          </form>
        )}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button type="submit" form="desig-form" disabled={busy || !form}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function DesignationFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  return <EditDialog id={id ? Number(id) : null} onClose={() => nav('/designations')} />
}
