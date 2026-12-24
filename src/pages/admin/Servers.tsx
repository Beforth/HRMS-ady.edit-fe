import { AutoStat, StatGrid } from '@/components/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, PlusIcon, SearchIcon, ServerIcon, TrashIcon, UsersIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Server { id: number; name: string; host: string; protocol: string; protocol_display: string; description: string; is_active: boolean; users: number }
interface List { rows: Server[]; page: number; page_count: number; total: number; protocols: { value: string; label: string }[]; caps: { manage: boolean; assign: boolean }; stats: { total: number; active: number } }
interface Access { server: { id: number; name: string }; current: number[]; employees: { id: number; name: string; emp_id: string; department: string; active: boolean }[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const STATUS = [{ value: '', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]

function AccessDialog({ id, onClose }: { id: number; onClose: (c: boolean) => void }) {
  const [d, setD] = useState<Access | null>(null)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<Access>(`/api/app/servers/${id}/access/`).then((r) => { setD(r); setPicked(new Set(r.current)) }).catch((e) => setError(msg(e))) }, [id])
  async function save() {
    setBusy(true); setError('')
    try { const r = await api<{ message: string }>(`/api/app/servers/${id}/access/save/`, { method: 'POST', body: { employee_ids: [...picked] } }); toast.success(r.message); onClose(true) }
    catch (e) { setError(msg(e)); setBusy(false) }
  }
  const shown = (d?.employees ?? []).filter((e) => !q.trim() || `${e.name} ${e.emp_id} ${e.department}`.toLowerCase().includes(q.trim().toLowerCase()))
  const toggle = (i: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(i)) n.add(i); return n })
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Who can use {d?.server.name ?? 'this server'}</DialogTitle><DialogDescription>{picked.size} selected</DialogDescription></DialogHeader>
        {!d && !error && <Skeleton className="h-48 w-full" />}
        {d && <>
          <Input placeholder="Search people" aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="max-h-72 overflow-y-auto rounded-md border">
            {shown.map((e) => (
              <label key={e.id} className="flex cursor-pointer items-center gap-3 border-b px-3 py-2 text-sm last:border-0 hover:bg-muted/50">
                <Checkbox checked={picked.has(e.id)} onCheckedChange={() => toggle(e.id)} />
                <span className="flex-1">{e.name}<span className="ml-2 text-xs text-muted-foreground">{[e.emp_id, e.department].filter(Boolean).join(' · ')}</span></span>
                {!e.active && <Badge>Inactive</Badge>}
              </label>
            ))}
            {shown.length === 0 && <p className="p-3 text-sm text-muted-foreground">Nobody matches.</p>}
          </div>
        </>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy || !d} onClick={() => void save()}>{busy ? 'Saving…' : 'Save access'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Servers() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const nav = useNavigate()
  const [access, setAccess] = useState<number | null>(null)
  const [del, setDel] = useState<Server | null>(null)
  const [busy, setBusy] = useState(false)
  const latest = useRef(0)
  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<List>(`/api/app/servers/?${query}`).then((r) => { if (id === latest.current) { setD(r); setError('') } }).catch((e) => { if (id === latest.current) setError(msg(e)) }).finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])
  const set = (changes: Record<string, string>, keepPage = false) => {
    const next = new URLSearchParams(sp)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!keepPage) next.delete('page')
    setSp(next, { replace: true })
  }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])
  async function act(id: number, path: string, done: string) {
    setBusy(true)
    try { await api(`/api/app/servers/${id}/${path}/`, { method: 'POST', body: {} }); toast.success(done); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  const rows = d?.rows ?? []
  const caps = d?.caps
  return (
    <>
      <PageHeader title="Servers" description="Remote servers people can connect to."
        actions={caps?.manage ? <Button onClick={() => nav(`/servers/new`)}><PlusIcon /> Add server</Button> : undefined} />
      {d && <StatGrid cols={3}><AutoStat label="Total servers" value={d.stats.total} icon={<ServerIcon />} tip="Every server added, whatever the filter below says." /><AutoStat label="Active servers" value={d.stats.active} tip="People can connect to these." /><AutoStat label="Inactive servers" value={d.stats.total - d.stats.active} tip="Switched off. Nobody can connect." /></StatGrid>}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Name or address" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <Segmented value={sp.get('status') ?? ''} onValueChange={(v) => set({ status: v })} options={STATUS} />
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !d ? <div className="grid gap-2 p-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : rows.length === 0 ? <div className="p-6"><EmptyState title="No servers found." /></div> : (
            <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <div className="overflow-x-auto"><Table>
                <TableHeader><TableRow><TableHead>Server</TableHead><TableHead>Address</TableHead><TableHead>Protocol</TableHead><TableHead>People</TableHead><TableHead>Status</TableHead><TableHead className="w-36" /></TableRow></TableHeader>
                <TableBody>{rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell><div className="font-medium">{s.name}</div>{s.description && <div className="max-w-xs truncate text-xs text-muted-foreground">{s.description}</div>}</TableCell>
                    <TableCell><code>{s.host}</code></TableCell><TableCell>{s.protocol_display}</TableCell><TableCell>{s.users}</TableCell>
                    <TableCell><Badge variant={s.is_active ? 'success' : 'default'}>{s.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {caps?.assign && <Button size="xs" variant="ghost" title="Who can use it" aria-label={`Access for ${s.name}`} onClick={() => setAccess(s.id)}><UsersIcon /></Button>}
                      {caps?.manage && <>
                        <Button size="xs" variant="ghost" disabled={busy} onClick={() => void act(s.id, 'toggle', s.is_active ? 'Server deactivated.' : 'Server activated.')}>{s.is_active ? 'Turn off' : 'Turn on'}</Button>
                        <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${s.name}`} onClick={() => nav(`/servers/${s.id}/edit`)}><EditIcon /></Button>
                        <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${s.name}`} onClick={() => setDel(s)}><TrashIcon /></Button></>}
                    </TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table></div>
              <div className="border-t p-3"><Pagination page={d.page} pageCount={d.page_count} onPageChange={(p) => set({ page: String(p) }, true)} /></div>
            </div>
          )}
      </Card>
      {access !== null && <AccessDialog id={access} onClose={(c) => { setAccess(null); if (c) load() }} />}
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>People lose access to it. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => del && void act(del.id, 'delete', 'Server deleted.')}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
