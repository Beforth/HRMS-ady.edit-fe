import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { BriefcaseIcon, Building2Icon, CalendarDaysIcon, ClipboardCheckIcon, ClipboardIcon, ClipboardListIcon, ClockIcon, CogIcon, GiftIcon, LayoutGridIcon, MegaphoneIcon,
  PieChartIcon, PlusIcon, RadioIcon, SearchIcon, ServerIcon, ShieldCheckIcon, UserMinusIcon, UsersIcon, WalletIcon } from '@/components/ui/icons'
import { usePager } from '@/components/shared'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Perm } from './PermissionPicker'

const LEVEL = ['', 'View', 'Create', 'Edit', 'Delete', 'Admin']
const nice = (c: string) => c.charAt(0).toUpperCase() + c.slice(1).replace(/_/g, ' ')
const label = (p: Perm) => (p.category_label && p.category_label !== p.category ? p.category_label : nice(p.category))
const ALL = '__all__'

/** Rail icon by the first word of a group's name; anything new gets the shield. */
const GROUP_ICONS: Record<string, typeof ClockIcon> = {
  attendance: ClockIcon, dsr: ClipboardListIcon, employee: UsersIcon, expense: WalletIcon, forms: ClipboardIcon, holiday: GiftIcon, intranet: LayoutGridIcon,
  leave: CalendarDaysIcon, marketing: MegaphoneIcon, onboarding: ClipboardCheckIcon, organization: Building2Icon, presence: RadioIcon, recruitment: BriefcaseIcon,
  reports: PieChartIcon, resignation: UserMinusIcon, server: ServerIcon, service: CogIcon,
}
const groupIcon = (name: string) => GROUP_ICONS[name.split(' ')[0]!.toLowerCase()] ?? ShieldCheckIcon

/** Side panel for one permission: what it is and where it is used. */
function PermissionDrawer({ p, onClose }: { p: Perm; onClose: () => void }) {
  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="overflow-y-auto sm:max-w-md">
        <SheetHeader><SheetTitle>{p.name}</SheetTitle><SheetDescription>{p.description || 'No description.'}</SheetDescription></SheetHeader>
        <div className="grid gap-5">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <div className="col-span-2"><dt className="text-xs text-muted-foreground">Code</dt><dd><code className="rounded border bg-card px-1.5 py-0.5 text-[13px]">{p.code}</code></dd></div>
            <div><dt className="text-xs text-muted-foreground">Group</dt><dd>{label(p)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Kind of action</dt><dd>{p.level ? LEVEL[p.level] ?? p.level : '—'}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Needs approval to give</dt><dd>{p.requires_approval ? <Badge variant="warning">Yes</Badge> : 'No'}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Given to people directly</dt><dd className="tabular-nums">{p.direct_users ?? 0}</dd></div>
          </dl>
          <section>
            <h3 className="mb-2 text-sm font-semibold">Roles that include it</h3>
            {p.roles?.length ? (
              <ul className="divide-y rounded-lg border">{p.roles.map((r) => (
                <li key={r.id} className="flex items-center gap-2 px-3 py-2 text-sm"><ShieldCheckIcon className="size-4 text-muted-foreground" /><span className="flex-1">{r.name}</span>
                  <Button size="xs" variant="ghost" asChild><Link to={`/rbac/roles/${r.id}/edit`}>Edit role</Link></Button></li>
              ))}</ul>
            ) : <p className="text-sm text-muted-foreground">No role includes this permission. Only people given it directly have it.</p>}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default function Permissions() {
  const nav = useNavigate()
  const [rows, setRows] = useState<Perm[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '')   // the header search links here with ?q=
  const [cat, setCat] = useState('')
  const [open, setOpen] = useState<Perm | null>(null)
  useEffect(() => { api<{ rows: Perm[] }>('/api/app/rbac/permissions/').then((r) => setRows(r.rows)).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])
  const cats = useMemo(() => {
    const m = new Map<string, { label: string; n: number }>()
    for (const p of rows ?? []) m.set(p.category, { label: label(p), n: (m.get(p.category)?.n ?? 0) + 1 })
    return [...m.entries()].sort((a, b) => a[1].label.localeCompare(b[1].label))
  }, [rows])
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (rows ?? []).filter((p) => (!cat || p.category === cat) && (!s || `${p.code} ${p.name} ${p.description}`.toLowerCase().includes(s)))
  }, [rows, q, cat])
  const pager = usePager(shown.length)
  const { setPage } = pager
  useEffect(() => setPage(1), [q, cat, setPage])
  const none = (rows ?? []).filter((p) => !p.roles?.length && !p.direct_users).length
  return (
    <>
      <PageHeader title="Permissions" description="Every action the system can allow. Roles and people are given these."
        actions={<div className="flex gap-2"><Button variant="outline" onClick={() => nav('/rbac/roles')}><ShieldCheckIcon /> Roles</Button><Button onClick={() => nav('/rbac/permissions/new')}><PlusIcon /> New permission</Button></div>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <div className="@container"><div className="flex gap-5">
        <nav aria-label="Permission groups" className="hidden w-56 shrink-0 @5xl:block">
          <div className="sticky top-0 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border bg-card p-2">
            {[['', 'All permissions', rows?.length ?? 0] as const, ...cats.map(([k, v]) => [k, v.label, v.n] as const)].map(([k, l, n]) => {
              const Icon = groupIcon(k ? l : '')
              const on = cat === k
              return (
                <button key={k || 'all'} type="button" aria-current={on ? 'true' : undefined} onClick={() => setCat(k)}
                  className={cn('flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring', on ? 'bg-primary-soft font-semibold text-primary' : 'text-foreground/80 hover:bg-secondary')}>
                  <span className={cn('grid size-6 shrink-0 place-items-center rounded-md', on ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}><Icon className="size-3.5" /></span>
                  <span className="flex-1 truncate">{l}</span><span className="text-xs tabular-nums text-muted-foreground">{n}</span>
                </button>
              )
            })}
          </div>
        </nav>
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-sm"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input className="pl-8" aria-label="Search permissions" placeholder="Search by name, code or description" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="@5xl:hidden"><Select value={cat || ALL} onValueChange={(v) => setCat(v === ALL ? '' : v)}>
              <SelectTrigger className="w-56" aria-label="Group"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={ALL}>All permissions</SelectItem>{cats.map(([k, v]) => <SelectItem key={k} value={k}>{v.label} ({v.n})</SelectItem>)}</SelectContent></Select></div>
            {rows && <span className="ml-auto text-sm text-muted-foreground">{shown.length} of {rows.length}{none > 0 && ` · ${none} not used by any role or person`}</span>}
          </div>
          <Card className="overflow-hidden p-0">
            {!rows && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
              : rows && shown.length === 0 ? <div className="p-6"><EmptyState title="No permission matches." /></div> : rows && (
                <>
                  <div className="overflow-x-auto"><Table>
                    <TableHeader><TableRow><TableHead>Permission</TableHead>{!cat && <TableHead>Group</TableHead>}<TableHead className="text-right">Roles</TableHead><TableHead className="text-right">People</TableHead></TableRow></TableHeader>
                    <TableBody>{shown.slice(pager.start, pager.end).map((p) => (
                      <TableRow key={p.id} className="cursor-pointer" tabIndex={0} title="Click for details" onClick={() => setOpen(p)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(p) }}>
                        <TableCell className="max-w-md">
                          <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{p.name}</span><code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{p.code}</code></div>
                          {p.description && <div className="truncate text-xs text-muted-foreground">{p.description}</div>}
                        </TableCell>
                        {!cat && <TableCell className="whitespace-nowrap text-muted-foreground">{label(p)}</TableCell>}
                        <TableCell className="text-right tabular-nums" title={p.roles?.map((r) => r.name).join(', ')}>{p.roles?.length ? <Badge variant="primary">{p.roles.length}</Badge> : <span className="text-muted-foreground">0</span>}</TableCell>
                        <TableCell className="text-right tabular-nums">{p.direct_users ? p.direct_users : <span className="text-muted-foreground">0</span>}</TableCell>
                      </TableRow>
                    ))}</TableBody>
                  </Table></div>
                  {pager.bar}
                </>
              )}
          </Card>
        </div>
      </div></div>
      {open && <PermissionDrawer p={open} onClose={() => setOpen(null)} />}
    </>
  )
}
