import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { api } from '@/lib/api'

export default function PermissionForm() {
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', code: '', category: '', description: '' })
  const [cats, setCats] = useState<string[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<{ categories: string[] }>('/api/app/rbac/permissions/').then((r) => setCats(r.categories)).catch(() => undefined) }, [])
  async function save() {
    setBusy(true); setError('')
    try { await api('/api/app/rbac/permissions/create/', { method: 'POST', body: f }); toast.success('Permission created.'); nav('/rbac/permissions') } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>New permission</DialogTitle><DialogDescription>Adding a permission here only lists it. The page or button that uses it must check the same code in the code.</DialogDescription></DialogHeader>
        <Field label="Name" required htmlFor="pm-name"><Input id="pm-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Code" required htmlFor="pm-code" hint="Like module.action, e.g. asset.view"><Input id="pm-code" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></Field>
        <Field label="Category" htmlFor="pm-cat" hint="Pick one or type a new one (up to 20 letters)."><Input id="pm-cat" list="pm-cats" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /><datalist id="pm-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist></Field>
        <Field label="Description" htmlFor="pm-desc"><Textarea id="pm-desc" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav('/rbac/permissions')}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
