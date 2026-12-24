import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRightIcon } from '@/components/ui/icons'
import { breadcrumbsForPath } from '@/nav'

/** "Employees › All Employees › Edit": where you are, built from the sidebar. Earlier steps that are pages are links. */
export function Breadcrumbs() {
  const trail = breadcrumbsForPath(useLocation().pathname)
  if (!trail.length) return null
  return (
    <nav aria-label="Breadcrumb" className="mb-2 flex min-w-0 flex-wrap items-center gap-1 text-[13px] text-muted-foreground">
      {trail.map((c, i) => {
        const last = i === trail.length - 1
        return (
          <Fragment key={i}>
            {c.to && !last ? <Link to={c.to} className="rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{c.label}</Link>
              : <span aria-current={last ? 'page' : undefined} className={last ? 'font-medium text-foreground/80' : undefined}>{c.label}</span>}
            {!last && <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground/60" />}
          </Fragment>
        )
      })}
    </nav>
  )
}
