import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

interface Group { name: string; items: { title: string; href: string }[] }
let cached: Promise<Group[]> | null = null     // one fetch for the whole visit: the list does not change while you read reports
const load = () => (cached ??= api<{ groups: Group[] }>('/api/app/reports/').then((r) => r.groups).catch(() => { cached = null; return [] }))

/** Every report you may open, grouped, down the left of a report page. Hidden on small screens and in print. */
export function ReportRail({ href }: { href: string }) {
  const [groups, setGroups] = useState<Group[] | null>(null)
  useEffect(() => { load().then(setGroups) }, [])
  if (!groups?.length) return null
  return (
    <nav aria-label="Reports" className="print-hide hidden w-52 shrink-0 @6xl:block">
      <div className="sticky top-0 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">
        <Link to="/reports" className="mb-2 block px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">All reports</Link>
        {groups.map((g) => (
          <div key={g.name} className="mb-3">
            <div className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">{g.name}</div>
            {g.items.map((i) => {
              const on = i.href === href
              return (
                <Link key={i.href} to={i.href.replace(/^\/app/, '')} aria-current={on ? 'page' : undefined}
                  className={cn('block rounded-md px-2 py-1 text-[13px] leading-snug outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring',
                    on ? 'bg-primary/10 font-semibold text-primary hover:bg-primary/10' : 'text-foreground/80')}>{i.title}</Link>
              )
            })}
          </div>
        ))}
      </div>
    </nav>
  )
}
