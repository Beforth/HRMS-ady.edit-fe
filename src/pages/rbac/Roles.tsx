import { AutoStat, StatGrid } from '@/components/shared'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, KeyIcon, PlusIcon, ShieldCheckIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { RoleDrawer } from './RoleDrawer'

interface Role { id: number; name: string; role_type: string; description: string; is_system_role: boolean; permission_count: number; user_count: number }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Roles() {
  const nav = useNavigate()
  const [rows, setRows] = useState<Role[] | null>(null)
  const [error, setError] = useState('')
  const [del, setDel] = useState<Role | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ rows: Role[] }>('/api/app/rbac/roles/').then((r) => setRows(r.rows)).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/rbac/roles/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Role deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Role Definitions" description="A role is a bundle of permissions. Give a person a role to give them all of it."
        actions={<div className="flex gap-2"><Button variant="outline" onClick={() => nav('/rbac/permissions')}><KeyIcon /> Permissions</Button><Button onClick={() => nav('/rbac/roles/new')}><PlusIcon /> New role</Button></div>} />
      {rows && <StatGrid><AutoStat label="Total roles" value={rows.length} tip="Every role that exists." /><AutoStat label="Built-in roles" value={rows.filter((r) => r.is_system_role).length} tone="neutral" icon={<ShieldCheckIcon />} tip="Roles the system created. They cannot be deleted." /><AutoStat label="Custom roles" value={rows.filter((r) => !r.is_system_role).length} tone="info" icon={<KeyIcon />} tip="Roles your team made." /><AutoStat label="People with a role" value={rows.reduce((n, r) => n + r.user_count, 0)} tone="success" tip="Role assignments added up. Someone with two roles counts twice." /></StatGrid>}
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {!rows && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : rows && rows.length === 0 ? <div className="p-6"><EmptyState title="No roles yet." /></div> : rows && (
            <div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Role</TableHead><TableHead>Type</TableHead><TableHead>People</TableHead><TableHead>Permissions</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((r) => (
                <TableRow key={r.id} className="cursor-pointer" tabIndex={0} title="Click to see what this role can do" onClick={() => setOpen(r.id)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(r.id) }}>
                  <TableCell><div className="flex items-center gap-2 font-medium"><span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary"><ShieldCheckIcon className="size-4" /></span>{r.name}{r.is_system_role && <Badge variant="info">System</Badge>}</div>{r.description && <div className="ml-9 max-w-md truncate text-xs text-muted-foreground">{r.description}</div>}</TableCell>
                  <TableCell><code>{r.role_type}</code></TableCell>
                  <TableCell><Badge variant={r.user_count ? 'success' : 'default'}>{r.user_count}</Badge></TableCell>
                  <TableCell><Badge variant="primary">{r.permission_count}</Badge></TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${r.name}`} onClick={(e) => { e.stopPropagation(); nav(`/rbac/roles/${r.id}/edit`) }}><EditIcon /></Button>
                    {!r.is_system_role && <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${r.name}`} onClick={(e) => { e.stopPropagation(); setDel(r) }}><TrashIcon /></Button>}
                  </TableCell>
                </TableRow>
              ))}</TableBody>
            </Table></div>
          )}
      </Card>
      {open !== null && <RoleDrawer key={open} id={open} onClose={() => setOpen(null)} />}
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete role “{del?.name}”?</DialogTitle><DialogDescription>{del?.user_count ? `${del.user_count} people have this role and will lose it. ` : ''}This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
