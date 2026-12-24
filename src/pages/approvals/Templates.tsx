import { AutoStat, StatGrid } from '@/components/shared'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { ArrowRightIcon, BuildingIcon, ClockIcon, EditIcon, GitMergeIcon, LayersIcon, PlusIcon, TrashIcon, UsersIcon, WorkflowIcon, XIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { MultiPick } from './MultiPick'

export interface Level { level: number; approvers: { id: number; name: string }[] }
interface Tpl { id: number; name: string; description: string; category: string; category_label: string; levels_needed: number | null; steps: Level[]; departments: { id: number; name: string }[]; overrides: { route_id: number; id: number; name: string }[]; role_count: number; applied_total: number }
interface List { rows: Tpl[]; categories: { value: string; label: string }[] }
interface Opts { employees: { id: number; name: string; email: string; emp_id: string }[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const ALL = '__all__'

export function Flow({ steps }: { steps: Level[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {steps.map((s, i) => (
        <span key={s.level} className="flex items-center gap-1.5">
          {i > 0 && <ArrowRightIcon className="size-3.5 text-muted-foreground" />}
          <span className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/40 px-2 py-1 text-xs"><b className="grid size-5 place-items-center rounded-full bg-primary-soft text-[10px] text-primary">{s.level}</b>{s.approvers.map((a) => a.name).join(' / ')}</span>
        </span>
      ))}
    </div>
  )
}

export default function Templates() {
  const nav = useNavigate()
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState(ALL)
  const [del, setDel] = useState<Tpl | null>(null)
  const [assign, setAssign] = useState<Tpl | null>(null)
  const [people, setPeople] = useState<Opts['employees'] | null>(null)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<List>('/api/app/approvals/templates/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (d?.rows ?? []).filter((t) => (cat === ALL || t.category === cat) && (!s || `${t.name} ${t.description} ${t.steps.flatMap((x) => x.approvers.map((a) => a.name)).join(' ')} ${t.departments.map((x) => x.name).join(' ')}`.toLowerCase().includes(s)))
  }, [d, q, cat])
  async function act(path: string, done: string, after?: () => void) {
    setBusy(true)
    try { await api(path, { method: 'POST', body: {} }); toast.success(done); after?.(); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  async function openAssign(t: Tpl) {
    setAssign(t); setPicked(new Set())
    if (!people) api<Opts>('/api/app/approvals/templates/options/').then((r) => setPeople(r.employees)).catch((e) => toast.error(msg(e)))
  }
  async function saveAssign() {
    if (!assign) return
    setBusy(true)
    try { await api(`/api/app/approvals/templates/${assign.id}/assign/`, { method: 'POST', body: { employee_ids: [...picked] } }); toast.success('People assigned.'); setAssign(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Approval Template Builder" description="A template is the chain of people who approve a request. Map it to departments, roles or people."
        actions={<Button onClick={() => nav('/approvals/templates/new')}><PlusIcon /> New template</Button>} />
      {d && <StatGrid>
        <AutoStat label="Total templates" value={d.rows.length} icon={<WorkflowIcon />} tip="Every approval chain you have built." />
        <AutoStat label="In use" value={d.rows.filter((t) => t.applied_total > 0).length} tone="success" tip="Mapped to at least one department, role or person." />
        <AutoStat label="Not mapped yet" value={d.rows.filter((t) => t.applied_total === 0).length} tone="warning" icon={<ClockIcon />} tip="Built but nobody follows them. Use Template Mapping." />
        <AutoStat label="Categories" value={new Set(d.rows.map((t) => t.category)).size} tone="info" icon={<LayersIcon />} tip="Kinds of request the templates cover." />
      </StatGrid>}
      <div className="mb-4 flex flex-wrap gap-2">
        <Input aria-label="Search templates" placeholder="Search name, approver or department" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
        <Select value={cat} onValueChange={setCat}><SelectTrigger className="w-56" aria-label="Category"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All categories</SelectItem>{(d?.categories ?? []).map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select>
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <div className="grid gap-3"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>}
      {d && rows.length === 0 && <EmptyState title={d.rows.length ? 'No template matches.' : 'No approval templates yet.'} />}
      <div className="grid gap-3">
        {rows.map((t) => (
          <Card key={t.id} className="grid gap-3 p-4">
            <div className="flex flex-wrap items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary-soft text-primary"><GitMergeIcon className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-base font-semibold">{t.name}</h2><Badge variant="info">{t.category_label}</Badge><Badge>{t.levels_needed ? `${t.levels_needed} of ${t.steps.length} levels` : `all ${t.steps.length} level${t.steps.length === 1 ? '' : 's'}`}</Badge></div>
                {t.description && <p className="text-sm text-muted-foreground">{t.description}</p>}
              </div>
              <span className="flex gap-1">
                <Button size="xs" variant="ghost" title="Assign people" aria-label={`Assign people to ${t.name}`} onClick={() => void openAssign(t)}><UsersIcon /></Button>
                <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${t.name}`} onClick={() => nav(`/approvals/templates/${t.id}/edit`)}><EditIcon /></Button>
                <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${t.name}`} onClick={() => setDel(t)}><TrashIcon /></Button>
              </span>
            </div>
            <Flow steps={t.steps} />
            <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs">
              <span className="text-muted-foreground">Applies to:</span>
              {t.applied_total === 0 && <span className="text-muted-foreground">nobody yet — use Template Mapping</span>}
              {t.departments.map((x) => <Badge key={x.id} variant="primary"><BuildingIcon /> {x.name}</Badge>)}
              {t.role_count > 0 && <Badge variant="warning">{t.role_count} role{t.role_count === 1 ? '' : 's'}</Badge>}
              {t.overrides.map((o) => (
                <span key={o.route_id} className="inline-flex items-center gap-1 rounded-full border bg-card py-0.5 pl-2 pr-1 text-[11px]">{o.name}
                  <button className="grid size-4 place-items-center rounded-full hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove ${o.name} from ${t.name}`} disabled={busy} onClick={() => void act(`/api/app/approvals/templates/unassign/${o.route_id}/`, 'Assignment removed.')}><XIcon className="size-3" /></button></span>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>{del?.applied_total ? `It is mapped to ${del.applied_total} place(s); those mappings are removed too. ` : ''}Requests already in progress keep their steps. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => del && void act(`/api/app/approvals/templates/${del.id}/delete/`, 'Template deleted.', () => setDel(null))}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!assign} onOpenChange={(o) => { if (!o && !busy) setAssign(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign people to “{assign?.name}”</DialogTitle><DialogDescription>These people use this template for {assign?.category_label.toLowerCase()} requests, whatever their department or role says.</DialogDescription></DialogHeader>
          {!people ? <Skeleton className="h-48 w-full" /> : <MultiPick items={people.map((p) => ({ id: p.id, label: p.name, sub: p.emp_id }))} selected={picked} onChange={setPicked} placeholder="Search people" />}
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setAssign(null)}>Cancel</Button><Button disabled={busy || picked.size === 0} onClick={() => void saveAssign()}>{busy ? 'Saving…' : `Assign (${picked.size})`}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
