import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { FALLBACK, LOOK } from './reportLook'

interface Group { name: string; items: { title: string; href: string }[] }
let cached: Promise<Group[]> | null = null     // one fetch for the whole visit: the list does not change while you read reports
const load = () => (cached ??= api<{ groups: Group[] }>('/api/app/reports/').then((r) => r.groups).catch(() => { cached = null; return [] }))

/** Every report you may open, grouped, down the left of a report page. Hidden on small screens and in print. */
export function ReportRail({ href }: { href: string }) {
  const [groups, setGroups] = useState<Group[] | null>(null)
  useEffect(() => { load().then(setGroups) }, [])
  if (!groups?.length) return null
  return (
    <nav aria-label="Reports" className="print-hide hidden w-60 shrink-0 @6xl:block">
      <div className="sticky top-0 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border bg-card p-2">
        <Link to="/reports" className="mb-1 block rounded-md border-b px-2 py-2 text-sm font-semibold outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">All reports</Link>
        {groups.map((g) => {
          const look = LOOK[g.name] ?? FALLBACK
          return (
            <div key={g.name} className="mt-3">
              <div className="flex items-center gap-2 px-2 pb-1 text-xs font-semibold text-muted-foreground">
                <span className={cn('grid size-6 place-items-center rounded-md bg-current/10 [&_svg]:size-3.5', look.text)}>{look.icon}</span>{g.name}
              </div>
              <div className="ml-5 border-l pl-2">
                {g.items.map((i) => {
                  const on = i.href === href
                  return (
                    <Link key={i.href} to={i.href} aria-current={on ? 'page' : undefined}
                      className={cn('block rounded-md px-2 py-1.5 text-[13px] leading-snug outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                        on ? 'bg-primary-soft font-semibold text-primary' : 'text-foreground/80 hover:bg-secondary')}>{i.title}</Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </nav>
  )
}
