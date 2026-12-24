import { Tooltip } from '@/components/ui/tooltip'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { SearchIcon, UsersIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { ManagerRow } from './DepartmentForm'

type Status = 'empty' | 'ok' | 'match' | 'many' | 'none'
interface Cell { key: 'rp' | 'pm'; label: string; text: string; status: Status; pick: number | null; cands: { id: number; name: string; active: boolean }[] }
interface Row { id: number; name: string; state: 'ok' | 'fix'; ready: boolean; cells: Cell[] }
interface Dept { id: number; name: string; parent: string; people: number; reporting_manager: number | null; reporting_manager_name: string; performance_manager: number | null; performance_manager_name: string }
interface Data { counts: { all: number; fix: number; ok: number; ready: number }; can_set_managers: boolean; people: { id: number; name: string }[]; rows: Row[]; departments: Dept[] }

const NONE = '__none__'
const DOT: Record<Status, { cls: string; hint: string }> = {
  ok: { cls: 'bg-emerald-500', hint: 'Already the exact name' },
  match: { cls: 'bg-emerald-500', hint: 'One person fits' },
  many: { cls: 'bg-amber-500', hint: 'More than one person fits' },
  none: { cls: 'bg-red-500', hint: 'Nobody fits' },
  empty: { cls: 'bg-muted-foreground/40', hint: 'Nothing typed' },
}

function Picker({ cell, people, value, onChange, name }: { cell: Cell; people: Data['people']; value: string; onChange: (v: string) => void; name: string }) {
  const candIds = new Set(cell.cands.map((c) => c.id))
  return (
    <div className="grid gap-1.5">
      {cell.status === 'empty'
        ? <span className="text-xs text-muted-foreground">Nothing typed</span>
        : <div className="flex items-center gap-2 text-[13px]"><Tooltip content={DOT[cell.status].hint}><span className={`size-2 shrink-0 rounded-full ${DOT[cell.status].cls}`} /></Tooltip><span>Typed: <b>{cell.text}</b></span>{cell.status === 'ok' && <span className="text-xs text-muted-foreground">Already correct</span>}</div>}
      <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? '' : v)}>
        <SelectTrigger aria-label={`${cell.label} for ${name}`} className="h-8 text-[13px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{cell.status === 'empty' ? 'Leave empty' : cell.status === 'many' ? `Pick one of ${cell.cands.length}…` : 'Pick a person…'}</SelectItem>
          {cell.cands.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}{c.active ? '' : ' (inactive)'}</SelectItem>)}
          {people.filter((p) => !candIds.has(p.id)).map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

export default function PeopleMapping() {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'employees' | 'departments'>('employees')
  const [sp] = useSearchParams()                                      // from the header search: ?q=<name> shows that person whatever their state
  const [filter, setFilter] = useState<'fix' | 'ok' | 'all'>(sp.get('q') ? 'all' : 'fix')
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [picks, setPicks] = useState<Record<string, string>>({})     // `${rowId}:${rp|pm}` -> employee id
  const [ticked, setTicked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    api<Data>('/api/app/people-mapping/').then((r) => {
      setData(r); setError('')
      const p: Record<string, string> = {}
      r.rows.forEach((row) => row.cells.forEach((c) => { if (c.pick) p[`${row.id}:${c.key}`] = String(c.pick) }))
      setPicks(p); setTicked(new Set())
    }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.'))
  }, [])
  useEffect(load, [load])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (data?.rows ?? []).filter((r) => (filter === 'all' || r.state === filter) && (!s || r.name.toLowerCase().includes(s) || r.cells.some((c) => c.text.toLowerCase().includes(s))))
  }, [data, filter, q])
  const allShownTicked = shown.length > 0 && shown.every((r) => ticked.has(r.id))
  const flip = (id: number, on: boolean) => setTicked((t) => { const n = new Set(t); if (on) n.add(id); else n.delete(id); return n })
  const setPick = (row: number, key: string, v: string) => { setPicks((p) => ({ ...p, [`${row}:${key}`]: v })); if (v) flip(row, true) }

  async function apply() {
    if (!data) return
    setBusy(true)
    try {
      const rows = data.rows.filter((r) => ticked.has(r.id)).map((r) => ({ id: r.id, rp: picks[`${r.id}:rp`] ? Number(picks[`${r.id}:rp`]) : '', pm: picks[`${r.id}:pm`] ? Number(picks[`${r.id}:pm`]) : '' }))
      const r = await api<{ message: string }>('/api/app/people-mapping/apply/', { method: 'POST', body: { rows } })
      toast.success(r.message); load()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not apply.') } finally { setBusy(false) }
  }

  const managers = data?.people ?? []
  return (
    <>
      <PageHeader title="People Mapping" description="Reporting Person and Performance Manager are typed as free text. Match them to real employees here." />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!data && !error && <Skeleton className="h-64 w-full" />}
      {data && (
        <div className="grid gap-4">
          {data.can_set_managers && <div><Segmented value={tab} onValueChange={setTab} options={[{ value: 'employees', label: 'Employees' }, { value: 'departments', label: 'Departments' }]} /></div>}
          {tab === 'employees' ? (
            <Card className="overflow-hidden p-0">
              <div className="flex flex-wrap items-center gap-3 border-b p-4">
                <div className="min-w-60 flex-1"><Input aria-label="Search" leftIcon={<SearchIcon />} placeholder="Search employee or typed name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
                <Segmented value={filter} onValueChange={setFilter} options={[{ value: 'fix', label: `Needs fixing ${data.counts.fix}` }, { value: 'ok', label: `Already fine ${data.counts.ok}` }, { value: 'all', label: `All ${data.counts.all}` }]} />
                <Button variant="outline" size="sm" onClick={() => setTicked(new Set(data.rows.filter((r) => r.ready).map((r) => r.id)))}>Tick all green ({data.counts.ready})</Button>
              </div>
              {shown.length === 0 ? <div className="p-6"><EmptyState icon={<UsersIcon />} title={data.rows.length ? 'No rows match.' : 'Nothing to map.'} /></div> : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="w-10"><Checkbox aria-label="Tick all shown rows" checked={allShownTicked} onCheckedChange={(c) => setTicked((t) => { const n = new Set(t); shown.forEach((r) => (c ? n.add(r.id) : n.delete(r.id))); return n })} /></TableHead>
                      <TableHead>Employee</TableHead><TableHead>Reporting Person</TableHead><TableHead>Performance Manager</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {shown.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell><Checkbox aria-label={`Apply for ${r.name}`} checked={ticked.has(r.id)} onCheckedChange={(c) => flip(r.id, c === true)} /></TableCell>
                          <TableCell className="font-medium">{r.name}</TableCell>
                          {r.cells.map((c) => <TableCell key={c.key} className="min-w-64 align-top"><Picker cell={c} people={managers} name={r.name} value={picks[`${r.id}:${c.key}`] ?? ''} onChange={(v) => setPick(r.id, c.key, v)} /></TableCell>)}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
                <span className="text-sm text-muted-foreground">{ticked.size} {ticked.size === 1 ? 'row' : 'rows'} ticked. A row you tick gets the people picked in it; an empty pick is left as it is.</span>
                <Button disabled={busy || ticked.size === 0} onClick={() => void apply()}>{busy ? 'Applying…' : 'Apply to ticked rows'}</Button>
              </div>
            </Card>
          ) : <DepartmentsTab data={data} reload={load} />}
        </div>
      )}
    </>
  )
}

function DepartmentsTab({ data, reload }: { data: Data; reload: () => void }) {
  const [q, setQ] = useState('')
  const list = data.departments.filter((d) => !q.trim() || d.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Card className="grid gap-4 p-4">
      <p className="text-sm text-muted-foreground">Set each department's Reporting and Performance Manager. A sub-department with nothing set stays empty and does not use its parent's.</p>
      <Input aria-label="Search departments" leftIcon={<SearchIcon />} placeholder="Search departments" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 ? <EmptyState icon={<UsersIcon />} title="No departments found." /> : list.map((d) => (
        <div key={d.id} className="grid gap-3 border-t pt-4 first:border-0 first:pt-0 xl:grid-cols-[14rem_1fr_1fr]">
          <div><div className="font-medium">{d.name}</div><div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{d.parent && <Badge>in {d.parent}</Badge>}<span>{d.people} {d.people === 1 ? 'person' : 'people'}</span></div></div>
          <ManagerRow deptId={d.id} kind="reporting" label="Reporting manager" current={d.reporting_manager} currentName={d.reporting_manager_name} managers={data.people} onApplied={reload} />
          <ManagerRow deptId={d.id} kind="performance" label="Performance manager" current={d.performance_manager} currentName={d.performance_manager_name} managers={data.people} onApplied={reload} />
        </div>
      ))}
    </Card>
  )
}
