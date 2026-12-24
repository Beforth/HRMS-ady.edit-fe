import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { EditIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import type { Perm } from './PermissionPicker'

interface Detail {
  role: { id: number; name: string; role_type: string; description: string; is_system_role: boolean }
  permission_ids: number[]; users: { id: number; name: string; username: string; primary: boolean }[]; user_total: number
}
let catalogOnce: Promise<Perm[]> | null = null          // the permission list is the same for every role: fetch it once per visit
const catalog = () => (catalogOnce ??= api<{ rows: Perm[] }>('/api/app/rbac/permissions/').then((r) => r.rows).catch((e) => { catalogOnce = null; throw e }))

/** Side panel for one role: what it is, every permission it gives (by group) and who has it. */
export function RoleDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const [d, setD] = useState<Detail | null>(null)
  const [perms, setPerms] = useState<Perm[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => {
    api<Detail>(`/api/app/rbac/roles/${id}/`).then(setD).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
    catalog().then(setPerms).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
  }, [id])
  const groups = useMemo(() => {
    if (!d || !perms) return []
    const mine = new Set(d.permission_ids), s = q.trim().toLowerCase(), m = new Map<string, Perm[]>()
    for (const p of perms) if (mine.has(p.id) && (!s || `${p.name} ${p.code}`.toLowerCase().includes(s))) { const k = p.category_label && p.category_label !== p.category ? p.category_label : p.category.charAt(0).toUpperCase() + p.category.slice(1).replace(/_/g, ' '); m.set(k, [...(m.get(k) ?? []), p]) }
    return [...m.entries()]
  }, [d, perms, q])
  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{d?.role.name ?? 'Role'}</SheetTitle>
          <SheetDescription>{d?.role.description || (d ? 'No description.' : ' ')}</SheetDescription>
        </SheetHeader>
        {error && <Alert variant="danger" title={error} />}
        {(!d || !perms) && !error && <Skeleton className="h-48 w-full" />}
        {d && perms && (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center gap-2">
              {d.role.is_system_role && <Badge variant="primary">System role</Badge>}
              <code className="rounded border bg-card px-1.5 py-0.5 text-xs">{d.role.role_type}</code>
              <Button size="sm" variant="outline" className="ml-auto" asChild><Link to={`/rbac/roles/${d.role.id}/edit`}><EditIcon /> Edit role</Link></Button>
            </div>
            <div className="grid grid-cols-2 overflow-hidden rounded-lg border">
              <div className="px-4 py-3"><div className="text-xs text-muted-foreground">People with this role</div><div className="mt-0.5 text-2xl font-semibold tabular-nums">{d.user_total}</div></div>
              <div className="border-l px-4 py-3"><div className="text-xs text-muted-foreground">Permissions</div><div className="mt-0.5 text-2xl font-semibold tabular-nums">{d.permission_ids.length}</div></div>
            </div>
            <section>
              <div className="mb-2 flex items-center gap-2"><h3 className="text-sm font-semibold">What this role can do</h3>
                <Input aria-label="Search this role's permissions" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="ml-auto h-8 max-w-44" /></div>
              {groups.length === 0 ? <p className="text-sm text-muted-foreground">{d.permission_ids.length ? 'No permission matches.' : 'This role gives no permissions yet.'}</p> : (
                <div className="grid gap-3">{groups.map(([cat, items]) => (
                  <div key={cat}>
                    <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{cat}<span className="font-normal normal-case">{items.length}</span></div>
                    <ul className="divide-y rounded-lg border">{items.map((p) => (
                      <li key={p.id} className="flex items-baseline gap-2 px-3 py-1.5 text-sm"><span className="min-w-0 flex-1 truncate" title={p.description}>{p.name}</span><code className="shrink-0 text-[11px] text-muted-foreground">{p.code}</code></li>
                    ))}</ul>
                  </div>
                ))}</div>
              )}
            </section>
            <section>
              <h3 className="mb-2 text-sm font-semibold">People with this role</h3>
              {d.users.length === 0 ? <p className="text-sm text-muted-foreground">Nobody has this role.</p> : (
                <ul className="divide-y rounded-lg border">{d.users.map((u) => (
                  <li key={u.id} className="flex items-center gap-2 px-3 py-1.5 text-sm"><span className="min-w-0 flex-1 truncate">{u.name}</span>{u.primary && <Badge variant="success">Main role</Badge>}<span className="text-xs text-muted-foreground">{u.username}</span></li>
                ))}</ul>
              )}
              {d.user_total > d.users.length && <p className="mt-1 text-xs text-muted-foreground">Showing {d.users.length} of {d.user_total}.</p>}
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
