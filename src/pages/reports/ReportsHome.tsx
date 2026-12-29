import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ChevronRightIcon, SearchIcon,
} from '@/components/ui/icons'
import { api } from '@/lib/api'
import { FALLBACK, LOOK } from './reportLook'

interface Group { name: string; items: { title: string; desc: string; href: string }[] }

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
      {/* Columns, not a grid: groups have 1 to 6 reports, and a grid would leave holes under the short ones. */}
      <div className="gap-4 md:columns-2 2xl:columns-3">
        {shown.map((g) => {
          const look = LOOK[g.name] ?? FALLBACK
          return (
            <section key={g.name} className="mb-4 break-inside-avoid overflow-hidden rounded-xl border bg-card">
              <h2 className="flex items-center gap-3 border-b px-4 py-3 text-[15px] font-semibold">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg bg-current/10 [&_svg]:size-[18px] ${look.text}`}>{look.icon}</span>
                {g.name}
                <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">{g.items.length} {g.items.length === 1 ? 'report' : 'reports'}</span>
              </h2>
              <div className="divide-y">
                {g.items.map((i) => (
                  <Link key={i.href} to={i.href} className="group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium leading-snug group-hover:text-primary">{i.title}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{i.desc}</span>
                    </span>
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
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
