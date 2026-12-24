import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { FormGate } from '@/components/FormGate'
import { api } from '@/lib/api'
import { PermissionPicker, type Perm } from './PermissionPicker'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
interface Detail { role: { id: number; name: string; role_type: string; description: string; is_system_role: boolean }; permission_ids: number[] }

export default function RoleForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const [catalog, setCatalog] = useState<Perm[] | null>(null)
  const [f, setF] = useState({ name: '', role_type: '', description: '' })
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [ready, setReady] = useState(!id)
  const [system, setSystem] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api<{ rows: Perm[] }>('/api/app/rbac/permissions/').then((r) => setCatalog(r.rows)).catch((e) => setLoadError(msg(e)))
    if (id) api<Detail>(`/api/app/rbac/roles/${id}/`).then((d) => { setF({ name: d.role.name, role_type: d.role.role_type, description: d.role.description }); setSel(new Set(d.permission_ids)); setSystem(d.role.is_system_role); setReady(true) }).catch((e) => setLoadError(msg(e)))
  }, [id])
  if (!catalog || !ready || loadError) return <FormGate loading error={loadError} what="role" />
  async function save() {
    setBusy(true); setError('')
    try { await api(id ? `/api/app/rbac/roles/${id}/edit/` : '/api/app/rbac/roles/create/', { method: 'POST', body: { ...f, permissions: [...sel] } }); toast.success('Role saved.'); nav('/rbac/roles') }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>{id ? `Edit role` : 'New role'}</DialogTitle><DialogDescription>Pick what this role is allowed to do. People who already have the role get the change at once.</DialogDescription></DialogHeader>
        {system && <Alert variant="warning" title="This is a system role. Changing its permissions changes access for everyone who has it." />}
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <Field label="Role name" required htmlFor="rl-name"><Input id="rl-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Role type" required htmlFor="rl-type" hint="A short unique word, e.g. auditor. Small letters."><Input id="rl-type" value={f.role_type} onChange={(e) => setF({ ...f, role_type: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Description" htmlFor="rl-desc"><Textarea id="rl-desc" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field></div>
        </div>
        <PermissionPicker catalog={catalog} selected={sel} onChange={setSel} />
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => nav('/rbac/roles')}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
