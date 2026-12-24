import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BriefcaseIcon, CalendarDaysIcon, ClipboardListIcon, ClockIcon, SearchIcon, ShieldCheckIcon, UsersIcon, WalletIcon,
} from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Group { name: string; items: { title: string; desc: string; href: string }[] }

/** Each group has its own icon colour (whole class names for Tailwind). The icon sits in the group heading only; the rows are plain text. */
const LOOK: Record<string, { icon: React.ReactNode; text: string }> = {
  Attendance: { icon: <ClockIcon />, text: 'text-success' },
  Leave: { icon: <CalendarDaysIcon />, text: 'text-info' },
  'DSR and tasks': { icon: <ClipboardListIcon />, text: 'text-warning' },
  Expenses: { icon: <WalletIcon />, text: 'text-primary' },
  'People and exits': { icon: <UsersIcon />, text: 'text-violet-600 dark:text-violet-300' },
  Hiring: { icon: <BriefcaseIcon />, text: 'text-cyan-600 dark:text-cyan-300' },
  'Data quality and audit': { icon: <ShieldCheckIcon />, text: 'text-destructive' },
}
const FALLBACK = LOOK.Expenses

export default function ReportsHome() {
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => { api<{ groups: Group[] }>('/api/app/reports/').then((r) => setGroups(r.groups)).catch((e) => setError(e instanceof Error ? e.message : 'Could not load reports.')) }, [])
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (groups ?? []).map((g) => ({ ...g, items: g.items.filter((i) => !t || `${i.title} ${i.desc} ${g.name}`.toLowerCase().includes(t)) })).filter((g) => g.items.length)
  }, [groups, q])
  return (
    <>
      <PageHeader title="Reports" description="Pick a report. You only see the ones your role allows." />
      <div className="relative mb-6 w-full max-w-sm"><SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input className="pl-8" placeholder="Search reports" aria-label="Search reports" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {error && <Alert variant="danger" title={error} />}
      {!groups && !error && <Skeleton className="h-64 w-full" />}
      {groups && shown.length === 0 && <EmptyState title="No reports match." />}
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 2xl:grid-cols-3">
        {shown.map((g) => {
          const look = LOOK[g.name] ?? FALLBACK
          return (
            <section key={g.name} className="min-w-0">
              <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span className={`[&_svg]:size-4 ${look.text}`}>{look.icon}</span>{g.name}
              </h2>
              <div>
                {g.items.map((i) => (
                  <Link key={i.href} to={i.href.replace(/^\/app/, "")} className="-mx-2 block border-t px-2 py-3 outline-none transition-colors first:border-t-0 hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring">
                    <div className="text-[14px] font-semibold leading-snug">{i.title}</div>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{i.desc}</p>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}
