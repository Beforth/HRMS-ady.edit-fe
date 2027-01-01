import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Checkbox } from '@/components/ui/checkbox'
import { DonutChart } from '@/components/ui/charts'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { BuildingIcon, CakeIcon, CalendarCheckIcon, CalendarDaysIcon, CalendarIcon, CheckCircleIcon, ClipboardListIcon, ClockIcon, HourglassIcon, PlusIcon, UserCheckIcon, UsersIcon, XIcon } from '@/components/ui/icons'
import { useAuth } from '@/auth/AuthProvider'
import { api } from '@/lib/api'
import DeskHero from '@/pages/home/DeskHero'
import { AreaChart, DateChip, Empty, OutcomeBadge, Panel, Ring, Row, StatCard, type Tone } from '@/components/shared'

interface Home {
  today: string
  attention: { leave_waiting: number | null; dsr_waiting: number | null; my_leaves_pending: number | null }
  tasks: { enabled: boolean; pending_count: number; items: { id: number; title: string; description: string; due_at: string | null; is_overdue: boolean; assigned_by: string | null }[] }
  holidays: { date: string; name: string; type: string }[]
  birthdays: { id: number; name: string; picture?: string | null; date: string; days_until: number; is_today: boolean; designation?: string }[]
  quote: string
}
interface LeaveRow { id: number; person: string | null; picture?: string | null; type: string; from: string; to: string; days: string; status: string; status_label: string }
interface Dash {
  me: { checkin: { in: string | null; out: string | null; late: boolean }; month_days_present: number; leave: { pending: number; approved: number; recent: LeaveRow[] }; dsr_tasks: { id: number; date: string; title: string }[]; dsr_tasks_count: number } | null
  team: { size: number; present_today?: number; rate?: number; pending_leaves?: number; recent_leaves?: LeaveRow[] } | null
  company: {
    people?: { total: number; active: number; departments: number; designations: number; new_this_month: number; hiring: { label: string; value: number }[]; by_department: { label: string; value: number }[] }
    attendance?: { active: number; present: number; on_leave: number; not_marked: number; rate: number; late: { person: string; picture?: string | null; date: string }[] }
    leave?: { split: { pending: number; approved: number; rejected: number; cancelled: number }; waiting: LeaveRow[]; recent: LeaveRow[] }
    approvers?: { total: number; rows: { name: string; picture?: string | null; subtitle: string; pending: number; approved: number; rejected: number }[] }
  } | null
}

const dueText = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).replace(/[ap]m$/, (x) => x.toUpperCase())
const dayMonth = (iso: string) => new Date(iso + 'T00:00:00').toLocaleString('en-GB', { day: 'numeric', month: 'short' })
const tone = (s: string) => (s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : s === 'cancelled' ? 'default' : 'warning') as 'success' | 'danger' | 'default' | 'warning'
const daysAway = (iso: string, today: string) => Math.round((new Date(iso + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000)

function LeaveRows({ rows, empty }: { rows: LeaveRow[]; empty: string }) {
  if (rows.length === 0) return <Empty icon={<CheckCircleIcon />} text={empty} />
  return (
    <div className="grid gap-2 p-3">{rows.map((r) => (
      <Row key={r.id} to={`/leave/${r.id}`} lead={<Avatar name={r.person ?? r.type} src={r.picture ?? undefined} size="sm" />} title={r.person ?? r.type}
        sub={<>{r.person ? `${r.type} · ` : ''}{dayMonth(r.from)}{r.to !== r.from ? ` – ${dayMonth(r.to)}` : ''} ({r.days}d)</>} trail={<OutcomeBadge value={r.status} variant={tone(r.status)} dot label={r.status_label} />} />
    ))}</div>
  )
}

/** The requests waiting for you, as sticky notes on the desk. */
function WaitingNotes({ rows }: { rows: LeaveRow[] }) {
  const tilt = ['-rotate-1', 'rotate-1', 'rotate-[0.5deg]', '-rotate-[0.6deg]']
  return (
    <div className="grid gap-4 p-4 @md:grid-cols-2">
      {rows.slice(0, 6).map((r, i) => (
        <Link key={r.id} to={`/leave/${r.id}`} className={`relative block rounded-[3px] bg-[#fff1a6] px-3.5 pb-3 pt-4 text-[#3a2e1a] shadow-[0_8px_10px_-7px_rgb(60_40_10/0.5)] outline-none transition-transform hover:-translate-y-0.5 hover:rotate-0 focus-visible:ring-2 focus-visible:ring-ring/50 ${tilt[i % 4]}`}>
          <span aria-hidden className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff9a9a,#c81e1e_70%)] shadow-[0_2px_2px_rgb(0_0_0/0.35)]" />
          <span className="block truncate font-hand text-[22px] font-bold leading-5">{r.person ?? r.type}</span>
          <span className="mt-1 block truncate text-xs text-[#5a4a2a]">{r.person ? `${r.type} · ` : ''}{dayMonth(r.from)}{r.to !== r.from ? ` – ${dayMonth(r.to)}` : ''} ({r.days}d)</span>
          <span className="mt-3 block text-right font-hand text-lg font-bold leading-4 text-[#7a5c1e]">Review →</span>
        </Link>
      ))}
    </div>
  )
}

export default function Home() {
  const { user, can } = useAuth()
  const [d, setD] = useState<Home | null>(null)
  const [dash, setDash] = useState<Dash | null>(null)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    api<Home>('/api/app/home/').then((r) => { setD(r); setError('') }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load the page.'))
  }, [])
  useEffect(load, [load])
  useEffect(() => { api<Dash>('/api/app/dashboard/').then(setDash).catch(() => setDash(null)) }, [])   // the page still works without these blocks

  async function run(path: string, body?: unknown) {
    setBusy(true)
    try { await api(path, { method: 'POST', body }); load() } catch (e) { toast.error(e instanceof Error ? e.message : 'Something went wrong.') } finally { setBusy(false) }
  }
  async function addTask(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    await run('/api/app/todo/', { title: title.trim() })
    setTitle(''); setAdding(false)
  }

  if (error) return <Alert variant="danger" title={error} />
  if (!d) return <div className="grid gap-4"><Skeleton className="h-64 rounded-2xl" /><div className="grid gap-4 sm:grid-cols-4"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div></div>

  const me = dash?.me ?? null, team = dash?.team ?? null, c = dash?.company ?? null
  const a = d.attention
  const approvals = (a.leave_waiting ?? 0) + (a.dsr_waiting ?? 0)
  const name = user?.first_name || user?.full_name || ''
  const manager = a.leave_waiting !== null
  const buttons: [{ label: string; to: string; icon: 'user-plus' | 'calendar' }, { label: string; to: string; icon: 'user-plus' | 'calendar' }] = [
    can('employee.create') ? { label: 'Add Employee', to: '/employees/new', icon: 'user-plus' } : { label: 'Apply for Leave', to: '/leave/apply', icon: 'calendar' },
    manager ? { label: 'Review Leaves', to: '/leave?tab=pending-approvals', icon: 'calendar' } : { label: 'My Leaves', to: '/leave', icon: 'calendar' },
  ]
  const att = c?.attendance
  const ppl = c?.people
  const lv = c?.leave

  // The row of numbers under the desk: company numbers for people who may see them, otherwise their own.
  const kpis: { label: string; value: React.ReactNode; hint?: React.ReactNode; unit?: string; icon: React.ReactNode; tone: Tone; to?: string }[] = ppl ? [
    { label: 'Total Employees', value: ppl.total, hint: `+${ppl.new_this_month} this month`, icon: <UsersIcon />, tone: 'info', to: '/employees' },
    { label: 'Pending Leaves', value: a.leave_waiting ?? lv?.split.pending ?? 0, hint: 'awaiting approval', icon: <HourglassIcon />, tone: 'warning', to: '/leave' },
    ...(a.dsr_waiting !== null ? [{ label: 'DSR Approvals', value: a.dsr_waiting, hint: 'waiting for you', icon: <ClipboardListIcon />, tone: 'primary' as Tone, to: '/dsr/history?dsr_type=pending' }] : [{ label: 'Active Employees', value: ppl.active, hint: 'currently working', icon: <UserCheckIcon />, tone: 'primary' as Tone }]),
    { label: 'Departments', value: ppl.departments, hint: 'across the company', icon: <BuildingIcon />, tone: 'success', to: '/departments' },
  ] : me ? [
    { label: 'Pending Leaves', value: me.leave.pending, icon: <CalendarIcon />, tone: 'warning', to: '/leave' },
    { label: 'Approved Leaves', value: me.leave.approved, icon: <CheckCircleIcon />, tone: 'success', to: '/leave' },
    { label: 'Monthly Attendance', value: me.month_days_present, unit: 'days', icon: <ClockIcon />, tone: 'info', to: '/attendance/check-in-out' },
    { label: "Today's Status", value: me.checkin.in ? (me.checkin.late ? 'Late' : 'Present') : 'Not Marked', icon: <CalendarCheckIcon />, tone: 'primary' },
  ] : []

  const todos = d.tasks.enabled && (
    <Panel className="@2xl:col-span-2 @6xl:col-span-12" title="My To-Dos" action={<Button size="icon-sm" aria-label="Add a task" onClick={() => setAdding((v) => !v)}><PlusIcon /></Button>}>
      {adding && (
        <form className="flex gap-2 border-b p-3" onSubmit={(e) => void addTask(e)}>
          <Input autoFocus aria-label="New task" placeholder="What needs doing?" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" disabled={busy || !title.trim()}>Add</Button>
        </form>
      )}
      {d.tasks.items.length === 0 ? <Empty icon={<CheckCircleIcon />} text="All caught up">{!adding && <button className="text-sm font-medium text-primary hover:underline" onClick={() => setAdding(true)}>Add a task</button>}</Empty> : (
        <ul className="max-h-80 divide-y overflow-y-auto">
          {d.tasks.items.map((t) => (
            <li key={t.id} className="flex items-start gap-3 px-4 py-3">
              <Checkbox className="mt-0.5" aria-label={`Mark "${t.title}" done`} disabled={busy} checked={false} onCheckedChange={() => void run(`/api/app/todo/${t.id}/toggle/`)} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{t.title}</div>
                {t.description && <div className="line-clamp-2 text-xs text-muted-foreground">{t.description}</div>}
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  {t.assigned_by && <span>Assigned by {t.assigned_by}</span>}
                  {t.due_at && <Badge variant={t.is_overdue ? 'danger' : 'info'}>{t.is_overdue ? 'Overdue · ' : 'Due '}{dueText(t.due_at)}</Badge>}
                </div>
              </div>
              <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete "${t.title}"`} disabled={busy} onClick={() => void run(`/api/app/todo/${t.id}/delete/`)}><XIcon /></Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto border-t px-4 py-2 text-xs text-muted-foreground"><b className="text-foreground">{d.tasks.pending_count}</b> pending</div>
    </Panel>
  )

  const donut = lv && [{ label: 'Pending', value: lv.split.pending, color: 'var(--warning)' }, { label: 'Approved', value: lv.split.approved, color: 'var(--success)' }, { label: 'Rejected', value: lv.split.rejected, color: 'var(--destructive)' }, { label: 'Cancelled', value: lv.split.cancelled, color: 'var(--muted-foreground)' }]
  const lowerThree = { length: me && me.dsr_tasks_count > 0 ? 3 : 2 }   // tiles in the last row

  return (
    <div className="@container"><div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @6xl:grid-cols-12">
      <DeskHero name={name} approvals={approvals} approvalsTo={manager ? '/leave?tab=pending-approvals' : '/leave'}
        aside={att ? `${att.on_leave} on leave` : undefined} buttons={buttons} checkin={me ? me.checkin : null} quote={d.quote} birthday={d.birthdays.some((b) => b.is_today && b.name === user?.full_name)} />

      {att ? (
        <>
          <Link to="/attendance/records" className="group flex flex-col rounded-2xl border bg-card p-4 shadow-sm transition hover:border-success/50 hover:shadow-md @2xl:col-span-2 @6xl:col-span-4 @6xl:h-64">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Today's Attendance</h3><span className="inline-flex items-center gap-1.5 rounded-full border border-success/20 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success"><span className="size-1.5 animate-pulse rounded-full bg-success" /> Live</span></div>
            <div className="flex min-h-0 flex-1 items-center gap-4">
              <Ring value={att.rate}><span><b className="block text-xl tabular-nums">{att.rate}%</b><span className="text-[10px] text-muted-foreground">present</span></span></Ring>
              <ul className="grid flex-1 gap-2.5 text-xs">
                <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-success" /><span className="text-muted-foreground">Present</span><b className="ml-auto text-sm tabular-nums">{att.present}</b></li>
                <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-warning" /><span className="text-muted-foreground">On leave</span><b className="ml-auto text-sm tabular-nums">{att.on_leave}</b></li>
                <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-muted-foreground/40" /><span className="text-muted-foreground">Not marked</span><b className="ml-auto text-sm tabular-nums">{att.not_marked}</b></li>
              </ul>
            </div>
            <p className="text-[11px] text-muted-foreground">of {att.active} active employees</p>
          </Link>
          <div className="grid gap-4 @md:grid-cols-2 @2xl:col-span-2 @6xl:col-span-8 @6xl:h-64 @6xl:grid-rows-2">{kpis.map((k) => <StatCard key={k.label} {...k} />)}</div>
        </>
      ) : kpis.length > 0 && (
        <div className="grid gap-4 @md:grid-cols-2 @2xl:col-span-2 @6xl:col-span-12 @6xl:grid-cols-4">{kpis.map((k) => <StatCard key={k.label} {...k} />)}</div>
      )}

      {team && (
        <Panel className="@2xl:col-span-2 @6xl:col-span-12" title="My Team" note="departments you manage">
          {/* attendance is the headline; the leave list sits beside it on wide screens */}
          <div className="@container grid">
            <div className="grid @3xl:grid-cols-[18rem_1fr]">
              <div className="grid content-start gap-3 border-b bg-muted/40 p-4 @3xl:border-b-0 @3xl:border-r">
                {team.present_today !== undefined ? (
                  <>
                    <p className="flex items-baseline gap-1.5"><b className="text-4xl font-semibold leading-none tabular-nums text-success">{team.present_today}</b><span className="text-sm text-muted-foreground">of {team.size} present today</span></p>
                    <Progress value={team.rate ?? 0} tone="success" aria-label="Team present today" />
                    <p className="text-xs tabular-nums text-muted-foreground">{team.rate}% of the team</p>
                  </>
                ) : (
                  <p className="flex items-baseline gap-1.5"><b className="text-4xl font-semibold leading-none tabular-nums">{team.size}</b><span className="text-sm text-muted-foreground">{team.size === 1 ? 'person' : 'people'}</span></p>
                )}
                {team.pending_leaves !== undefined && (
                  <Link to="/leave" className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring/40">
                    <HourglassIcon className="size-4 text-warning" /><span className="flex-1">Leave pending</span><b className="tabular-nums">{team.pending_leaves}</b>
                  </Link>
                )}
              </div>
              <LeaveRows rows={team.recent_leaves ?? []} empty="No recent leave in your team" />
            </div>
          </div>
        </Panel>
      )}

      {ppl && (
        <>
          <Panel className="h-80 @2xl:col-span-2 @6xl:col-span-6" title="Employee Growth" note="new hires · last 12 months">
            <div className="flex flex-1 items-center p-3"><div className="w-full">{ppl.hiring.every((p) => !p.value) ? <Empty icon={<UsersIcon />} text="Nobody joined in the last 12 months" /> : <AreaChart data={ppl.hiring} />}</div></div>
          </Panel>
          <Panel className={`h-80 ${donut ? '@6xl:col-span-3' : '@2xl:col-span-2 @6xl:col-span-6'}`} title="Workforce" to="/departments" toLabel="By department">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {ppl.by_department.length === 0 ? <Empty icon={<BuildingIcon />} text="No department data" /> : ppl.by_department.map((x) => (
                <div key={x.label}>
                  <div className="mb-1 flex justify-between text-xs"><span className="truncate pr-2 font-medium text-muted-foreground">{x.label}</span><b>{x.value}</b></div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.value / Math.max(...ppl.by_department.map((y) => y.value), 1)) * 100}%` }} /></div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 border-t text-center">
              <Link to="/departments" className="rounded-bl-2xl py-2.5 transition-colors hover:bg-muted"><p className="text-lg font-bold leading-none">{ppl.departments}</p><p className="mt-1 text-[11px] text-muted-foreground">Departments</p></Link>
              <Link to="/designations" className="rounded-br-2xl border-l py-2.5 transition-colors hover:bg-muted"><p className="text-lg font-bold leading-none">{ppl.designations}</p><p className="mt-1 text-[11px] text-muted-foreground">Designations</p></Link>
            </div>
          </Panel>
          {donut && lv && (
            <Panel className="h-80 @6xl:col-span-3" title="Leave Overview" to="/leave">
              <div className="flex flex-1 items-center justify-center p-3">
                {Object.values(lv.split).every((v) => !v) ? <Empty icon={<CalendarIcon />} text="No leave requests yet" /> : <DonutChart data={donut} size={120} thickness={16} className="justify-center" centerLabel={<span><b className="block text-xl">{Object.values(lv.split).reduce((s, v) => s + v, 0)}</b><span className="text-[10px] text-muted-foreground">requests</span></span>} />}
              </div>
            </Panel>
          )}
        </>
      )}

      {todos}

      {lv ? (
        <Panel className={`@2xl:col-span-2 ${c?.approvers?.rows.length || att?.late.length ? '@6xl:col-span-6' : '@6xl:col-span-12'}`} title={lv.waiting.length ? 'Waiting for you' : 'Recent Leave Applications'} to="/leave">{lv.waiting.length ? <WaitingNotes rows={lv.waiting} /> : <LeaveRows rows={lv.recent} empty="No leave requests yet" />}</Panel>
      ) : me && me.leave.recent.length > 0 && (
        <Panel className="@2xl:col-span-2 @6xl:col-span-6" title="My Recent Leave" to="/leave"><LeaveRows rows={me.leave.recent} empty="" /></Panel>
      )}
      {c?.approvers && c.approvers.rows.length > 0 && (
        <Panel className="@2xl:col-span-2 @6xl:col-span-6" title="Approver Summary" note={String(c.approvers.total)} to="/leave/balances">
          <div className="p-3">
            <div className="mb-1 grid grid-cols-[1fr_repeat(3,2.5rem)] px-3 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"><span>Approver</span><span className="text-center text-warning">Pend</span><span className="text-center text-success">Appr</span><span className="text-center text-destructive">Rej</span></div>
            <div className="grid gap-2">{c.approvers.rows.map((r) => (
              <div key={r.name} className="grid grid-cols-[1fr_repeat(3,2.5rem)] items-center rounded-xl border bg-muted/40 px-3 py-2">
                <span className="flex min-w-0 items-center gap-3"><Avatar name={r.name} src={r.picture ?? undefined} size="sm" /><span className="min-w-0"><span className="block truncate text-sm font-semibold">{r.name}</span><span className="block truncate text-xs text-muted-foreground">{r.subtitle}</span></span></span>
                <b className={`text-center text-sm tabular-nums ${r.pending ? 'text-warning' : 'text-muted-foreground/50'}`}>{r.pending}</b>
                <b className={`text-center text-sm tabular-nums ${r.approved ? 'text-success' : 'text-muted-foreground/50'}`}>{r.approved}</b>
                <b className={`text-center text-sm tabular-nums ${r.rejected ? 'text-destructive' : 'text-muted-foreground/50'}`}>{r.rejected}</b>
              </div>
            ))}</div>
          </div>
        </Panel>
      )}
      {att && att.late.length > 0 && (
        <Panel className="@2xl:col-span-2 @6xl:col-span-6" title="Latest Late Arrivals" to="/attendance/records">
          <div className="grid gap-2 p-3">{att.late.map((l, i) => <Row key={i} lead={<Avatar name={l.person} src={l.picture ?? undefined} size="sm" />} title={l.person} trail={<Badge variant="warning">{dayMonth(l.date)}</Badge>} />)}</div>
        </Panel>
      )}

      {me && me.dsr_tasks_count > 0 && (
        <Panel className={lowerThree.length === 3 ? '@2xl:col-span-2 @6xl:col-span-4' : '@6xl:col-span-6'} title="Pending Tasks" note={String(me.dsr_tasks_count)} to="/dsr/log">
          <div className="grid gap-2 p-3">{me.dsr_tasks.map((t) => <Row key={t.id} to="/dsr/log" lead={<span className="grid size-9 place-items-center rounded-full bg-warning/10 text-warning"><ClipboardListIcon className="size-4" /></span>} title={t.title || 'Daily report'} sub={dayMonth(t.date)} />)}</div>
        </Panel>
      )}
      <Panel className={lowerThree.length === 3 ? '@6xl:col-span-4' : '@6xl:col-span-6'} title="Upcoming Holidays" to="/holidays" toLabel="Calendar">
        {d.holidays.length === 0 ? <Empty icon={<CalendarDaysIcon />} text="No upcoming holidays" /> : (
          <div className="grid gap-2 p-3">{d.holidays.map((h) => {
            const n = daysAway(h.date, d.today)
            return <Row key={h.date + h.name} lead={<DateChip iso={h.date} />} title={h.name} sub={`${new Date(h.date + 'T00:00:00').toLocaleString('en-GB', { weekday: 'long' })} · ${n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `${n} days`}`} />
          })}</div>
        )}
      </Panel>
      <Panel className={lowerThree.length === 3 ? '@6xl:col-span-4' : '@6xl:col-span-6'} title="Upcoming Birthdays" note={new Date().toLocaleString('en-GB', { month: 'long' })}>
        {d.birthdays.length === 0 ? <Empty icon={<CakeIcon />} text="No more birthdays this month" /> : (
          <div className="grid gap-2 p-3">{d.birthdays.map((b) => (
            <Row key={b.id} lead={<Avatar name={b.name} src={b.picture ?? undefined} size="sm" />} title={b.name} sub={b.designation}
              trail={b.is_today ? <Badge variant="success">Today</Badge> : <Badge variant="danger"><CakeIcon /> {dayMonth(b.date)}</Badge>} />
          ))}</div>
        )}
      </Panel>
    </div></div>
  )
}
