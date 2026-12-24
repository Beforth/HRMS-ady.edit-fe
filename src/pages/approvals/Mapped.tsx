import { AutoStat, StatGrid, usePager } from '@/components/shared'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { BuildingIcon, ShieldIcon, TrashIcon, UserIcon, WorkflowIcon, XIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Row { target_type: 'employee' | 'department' | 'role' | 'system'; target: { id: number; name: string }; mappings: { id: number; workflow: string; template: string }[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const KIND = { employee: ['Person', 'info', UserIcon], department: ['Department', 'primary', BuildingIcon], role: ['Role', 'warning', ShieldIcon], system: ['Default', 'default', ShieldIcon] } as const

export default function Mapped() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [del, setDel] = useState<{ ids: number[]; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ rows: Row[] }>('/api/app/approvals/mapped/').then((r) => { setRows(r.rows); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (rows ?? []).filter((r) => (type === 'all' || r.target_type === type) && (!s || `${r.target.name} ${r.mappings.map((m) => `${m.workflow} ${m.template}`).join(' ')}`.toLowerCase().includes(s)))
  }, [rows, q, type])
  const pager = usePager(shown.length, 25)
  const { setPage } = pager
  useEffect(() => setPage(1), [q, type, setPage])
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api('/api/app/approvals/mapped/delete/', { method: 'POST', body: { route_ids: del.ids } }); toast.success('Mapping removed.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Mapped Approval Routes" description="Who follows which approval template, for each type of request." />
      {rows && <StatGrid>
        <AutoStat label="Total mapped" value={rows.length} icon={<WorkflowIcon />} tip="Departments, roles and people that follow an approval template." />
        <AutoStat label="Departments" value={rows.filter((r) => r.target_type === 'department').length} tone="info" icon={<BuildingIcon />} />
        <AutoStat label="People" value={rows.filter((r) => r.target_type === 'employee').length} tone="success" icon={<UserIcon />} />
        <AutoStat label="Roles" value={rows.filter((r) => r.target_type === 'role').length} tone="warning" icon={<ShieldIcon />} />
      </StatGrid>}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input aria-label="Search mappings" placeholder="Search name or template" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Segmented value={type} onValueChange={setType} options={[{ value: 'all', label: 'All' }, { value: 'department', label: 'Departments' }, { value: 'employee', label: 'People' }, { value: 'role', label: 'Roles' }]} />
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!rows && !error && <Skeleton className="h-64 w-full" />}
      {rows && shown.length === 0 && <EmptyState title={rows.length ? 'Nothing matches.' : 'Nothing is mapped yet.'} />}
      <div className="grid gap-3 md:grid-cols-2">
        {shown.slice(pager.start, pager.end).map((r) => {
          const [label, variant, Icon] = KIND[r.target_type]
          return (
            <Card key={`${r.target_type}-${r.target.id}`} className="grid gap-2 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Icon className="size-4" /></span>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{r.target.name}</p><Badge variant={variant}>{label}</Badge></div>
                {r.target_type !== 'system' && <Button size="xs" variant="ghost" title="Delete all" aria-label={`Delete all mappings of ${r.target.name}`} onClick={() => setDel({ ids: r.mappings.map((m) => m.id), text: `all ${r.mappings.length} mapping(s) of ${r.target.name}` })}><TrashIcon /></Button>}
              </div>
              <ul className="grid gap-1">
                {r.mappings.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5 text-sm"><span className="w-40 shrink-0 text-xs font-medium text-muted-foreground">{m.workflow}</span><span className="flex-1 truncate">{m.template}</span>
                    <button className="grid size-5 place-items-center rounded-full hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove ${m.workflow} mapping of ${r.target.name}`} onClick={() => setDel({ ids: [m.id], text: `the ${m.workflow} mapping of ${r.target.name}` })}><XIcon className="size-3.5" /></button></li>
                ))}
              </ul>
            </Card>
          )
        })}
      </div>
      {pager.bar && <Card className="mt-3 overflow-hidden p-0">{pager.bar}</Card>}
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Remove mapping?</DialogTitle><DialogDescription>This removes {del?.text}. Those requests then fall back to the next rule (role, department or default).</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Removing…' : 'Remove'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
