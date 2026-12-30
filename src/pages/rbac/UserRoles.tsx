import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { ClipboardCheckIcon, KeyIcon, TrashIcon, UserCogIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Row { id: number; user_id: number; name: string; picture?: string | null; username: string; email: string; role: { id: number; name: string; role_type: string } }
interface List { rows: Row[]; page: number; pages: number; total: number; roles: { id: number; name: string }[]; can_assign_roles: boolean; can_assign_permissions: boolean; can_approve: boolean }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const ALL = '__all__'

export default function UserRoles() {
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(sp.get('search') ?? '')
  const [give, setGive] = useState<Row | null>(null)
  const [pick, setPick] = useState('')
  const [reason, setReason] = useState('')
  const [take, setTake] = useState<Row | null>(null)
  const [busy, setBusy] = useState(false)
  const query = sp.toString()
  const load = useCallback(() => { api<List>(`/api/app/rbac/users/?${query}`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [query])
  useEffect(load, [load])
  useEffect(() => { const t = setTimeout(() => { if ((sp.get('search') ?? '') !== q.trim()) { const n = new URLSearchParams(sp); if (q.trim()) n.set('search', q.trim()); else n.delete('search'); n.delete('page'); setSp(n, { replace: true }) } }, 350); return () => clearTimeout(t) }, [q, sp, setSp])
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n) }
  async function send(path: string, body: unknown, done: () => void) {
    setBusy(true)
    try { const r = await api<{ message: string }>(path, { method: 'POST', body }); toast.success(r.message); done(); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="User Roles" description="Who has which role. Giving a role or a permission waits for an approver before it takes effect."
        actions={d?.can_approve ? <Button variant="outline" onClick={() => nav('/rbac/pending')}><ClipboardCheckIcon /> Pending requests</Button> : undefined} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input aria-label="Search people" placeholder="Search name, username or email" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Select value={sp.get('role') || ALL} onValueChange={(v) => set('role', v === ALL ? '' : v)}>
          <SelectTrigger className="w-52" aria-label="Filter by role"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All roles</SelectItem>{(d?.roles ?? []).map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : d && d.rows.length === 0 ? <div className="p-6"><EmptyState title="Nobody matches." /></div> : d && (
            <>
              <div className="overflow-x-auto"><Table>
                <TableHeader><TableRow><TableHead>Person</TableHead><TableHead>Role</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>{d.rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell><div className="flex items-center gap-3"><Avatar name={r.name} src={r.picture ?? undefined} size="sm" /><div><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.email || r.username}</div></div></div></TableCell>
                    <TableCell><Badge variant="primary">{r.role.name}</Badge></TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {d.can_assign_roles && <Button size="xs" variant="ghost" title="Give a role" aria-label={`Change role of ${r.name}`} onClick={() => { setGive(r); setPick(''); setReason('') }}><UserCogIcon /></Button>}
                      {d.can_assign_permissions && <Button size="xs" variant="ghost" title="Extra permissions" aria-label={`View ${r.name} extra permissions`} onClick={() => nav(`/rbac/users/${r.user_id}/permissions`)}><KeyIcon /></Button>}
                      {d.can_assign_roles && <Button size="xs" variant="ghost" title="Take this role away" aria-label={`Remove ${r.name} role ${r.role.name}`} onClick={() => setTake(r)}><TrashIcon /></Button>}
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table></div>
              <div className="border-t p-3"><Pagination page={d.page} pageCount={d.pages} onPageChange={(p) => set('page', String(p))} /></div>
            </>
          )}
      </Card>
      <Dialog open={!!give} onOpenChange={(o) => { if (!o && !busy) setGive(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Give {give?.name} a role</DialogTitle><DialogDescription>This sends a request. Once an approver accepts it, it replaces their current role ({give?.role.name}).</DialogDescription></DialogHeader>
          <Field label="Role" required htmlFor="ur-role">
            <Select value={pick} onValueChange={setPick}><SelectTrigger id="ur-role"><SelectValue placeholder="Choose a role" /></SelectTrigger>
              <SelectContent>{(d?.roles ?? []).map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent></Select>
          </Field>
          <Field label="Why (optional)" htmlFor="ur-why"><Textarea id="ur-why" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setGive(null)}>Cancel</Button>
            <Button disabled={busy || !pick} onClick={() => give && void send(`/api/app/rbac/users/${give.user_id}/assign-role/`, { role_id: pick, reason }, () => setGive(null))}>{busy ? 'Sending…' : 'Send request'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!take} onOpenChange={(o) => { if (!o && !busy) setTake(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Take “{take?.role.name}” away from {take?.name}?</DialogTitle><DialogDescription>This happens at once and does not need approval. They lose everything that role allows.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setTake(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={() => take && void send(`/api/app/rbac/users/roles/${take.id}/remove/`, {}, () => setTake(null))}>{busy ? 'Removing…' : 'Take it away'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
