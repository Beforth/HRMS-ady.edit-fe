import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { ArrowLeftIcon, ClockIcon, ShieldCheckIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'
import { PermissionPicker, type Perm } from './PermissionPicker'

interface Req { id: number; granted: boolean; permission: { code: string; name: string } | null; duration_days: number | null; expires_at: string | null; reason: string; requested_by: string }
interface Own { id: number; permission: Perm; granted: boolean; reason: string; expires_at: string | null; expired: boolean }
interface D { user: { id: number; name: string; username: string; is_superuser: boolean }; own: Own[]; from_roles: (Perm & { role: string })[]; pending: Req[]; catalog: Perm[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const FOR = [{ value: '', label: 'Always' }, { value: '1', label: '1 day' }, { value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: 'custom', label: 'Until a date' }]

export default function UserPermissions() {
  const { id } = useParams()
  const nav = useNavigate()
  const [d, setD] = useState<D | null>(null)
  const [error, setError] = useState('')
  const [sel, setSel] = useState<Set<number>>(new Set())
  const [grant, setGrant] = useState<'yes' | 'no'>('yes')
  const [forHow, setForHow] = useState('')
  const [until, setUntil] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<D>(`/api/app/rbac/users/${id}/permissions/`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [id])
  useEffect(load, [load])
  const have = useMemo(() => new Set((d?.own ?? []).filter((o) => !o.expired).map((o) => o.permission.id)), [d])
  async function submit() {
    setBusy(true)
    try {
      const r = await api<{ message: string }>(`/api/app/rbac/users/${id}/permissions/request/`, { method: 'POST', body: { permission_ids: [...sel], granted: grant === 'yes', access_for: forHow, expires_on: until, reason } })
      toast.success(r.message); setSel(new Set()); setReason(''); load()
    } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  async function remove(o: Own) {
    setBusy(true)
    try { await api(`/api/app/rbac/users/permissions/${o.id}/remove/`, { method: 'POST', body: {} }); toast.success('Permission removed.'); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  if (error) return <Alert variant="danger" title={error} />
  if (!d) return <div className="grid gap-3"><Skeleton className="h-10 w-64" /><Skeleton className="h-64" /></div>
  return (
    <>
      <PageHeader title={`Extra permissions · ${d.user.name}`} description="Permissions given to this person on top of their role, or taken away from it."
        actions={<Button variant="outline" onClick={() => nav('/rbac/users')}><ArrowLeftIcon /> Back</Button>} />
      {d.user.is_superuser && <Alert variant="info" title="This person is a super administrator and already has every permission." className="mb-4" />}
      <div className="grid gap-4">
        <Card className="grid gap-4 p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary"><ShieldCheckIcon className="size-4" /></span>Ask for permissions</h2>
          <PermissionPicker catalog={d.catalog} selected={sel} onChange={setSel} locked={have} />
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Action" htmlFor="up-grant"><Segmented value={grant} onValueChange={setGrant} options={[{ value: 'yes', label: 'Allow' }, { value: 'no', label: 'Block' }]} /></Field>
            {!d.user.is_superuser && <Field label="For how long" htmlFor="up-for">
              <Select value={forHow || 'always'} onValueChange={(v) => setForHow(v === 'always' ? '' : v)}><SelectTrigger id="up-for" className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>{FOR.map((o) => <SelectItem key={o.value || 'always'} value={o.value || 'always'}>{o.label}</SelectItem>)}</SelectContent></Select>
            </Field>}
            {forHow === 'custom' && <Field label="Until" htmlFor="up-until"><Input id="up-until" type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></Field>}
          </div>
          <Field label="Why (optional)" htmlFor="up-why"><Textarea id="up-why" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="flex items-center justify-between gap-3 border-t pt-3"><span className="text-xs text-muted-foreground">This sends a request. It takes effect after an approver accepts it.</span>
            <Button disabled={busy || sel.size === 0} onClick={() => void submit()}>{busy ? 'Sending…' : `Send request (${sel.size})`}</Button></div>
        </Card>

        {d.pending.length > 0 && (
          <Card className="p-4"><h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><ClockIcon className="size-4 text-warning" /> Waiting for approval</h2>
            <ul className="grid gap-2">{d.pending.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-2 text-sm"><Badge variant={r.granted ? 'success' : 'danger'}>{r.granted ? 'Allow' : 'Block'}</Badge><span className="font-medium">{r.permission?.name}</span><code className="text-xs text-muted-foreground">{r.permission?.code}</code><span className="ml-auto text-xs text-muted-foreground">asked by {r.requested_by}</span></li>)}</ul></Card>
        )}

        <Card className="overflow-hidden p-0">
          <h2 className="border-b bg-muted/40 px-4 py-2.5 text-sm font-semibold">Given directly to this person</h2>
          {d.own.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Nothing yet. They only have what their role gives.</p> : (
            <div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Permission</TableHead><TableHead>Effect</TableHead><TableHead>Until</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>{d.own.map((o) => (
                <TableRow key={o.id}>
                  <TableCell><div className="font-medium">{o.permission.name}</div><code className="text-xs text-muted-foreground">{o.permission.code}</code></TableCell>
                  <TableCell><Badge variant={o.granted ? 'success' : 'danger'}>{o.granted ? 'Allowed' : 'Blocked'}</Badge></TableCell>
                  <TableCell>{o.expires_at ? <Badge variant={o.expired ? 'default' : 'warning'}>{o.expired ? 'Ended ' : ''}{fmtDate(o.expires_at)}</Badge> : <span className="text-muted-foreground">Always</span>}</TableCell>
                  <TableCell className="text-right"><Button size="xs" variant="ghost" disabled={busy} title="Remove" aria-label={`Remove ${o.permission.name}`} onClick={() => void remove(o)}><TrashIcon /></Button></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table></div>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="mb-2 text-sm font-semibold">Coming from their role <Badge className="ml-1">{d.from_roles.length}</Badge></h2>
          {d.from_roles.length === 0 ? <p className="text-sm text-muted-foreground">Their role gives no permissions.</p> : (
            <ul className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">{d.from_roles.map((p) => <li key={p.id} className="flex items-center gap-2 text-sm"><code className="text-xs">{p.code}</code><span className="ml-auto text-xs text-muted-foreground">{p.role}</span></li>)}</ul>
          )}
        </Card>
      </div>
    </>
  )
}
