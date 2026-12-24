import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

/** A white panel with a ruled header, an optional note chip and an optional "View All" link. Use it for every titled block (lists, charts, forms). */
export function Panel({ title, note, to, toLabel = 'View All', action, className, children }: {
  title: string; note?: string; to?: string; toLabel?: string; action?: React.ReactNode; className?: string; children: React.ReactNode
}) {
  return (
    <section className={cn('flex flex-col rounded-2xl border bg-card shadow-sm', className)}>
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h3 className="flex items-baseline gap-2 text-base font-semibold">{title}{note && <span className="rounded-full bg-secondary px-2 text-[11px] font-medium text-muted-foreground">{note}</span>}</h3>
        <span className="flex items-center gap-3">{action}{to && <Link to={to} className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">{toLabel}</Link>}</span>
      </div>
      {children}
    </section>
  )
}
