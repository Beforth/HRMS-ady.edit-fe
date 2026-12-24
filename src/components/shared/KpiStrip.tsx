import { cn } from '@/lib/utils'
import type { Tone } from './StatCard'

export interface Kpi { label: string; value: React.ReactNode; hint?: string; tone?: Tone }

const TEXT: Record<Tone, string> = {
  primary: 'text-primary', success: 'text-success', warning: 'text-warning', danger: 'text-destructive', info: 'text-info', neutral: 'text-foreground',
}

/**
 * Many small numbers in one frame, divided by thin rules (a report's summary line, bigger than a row of cards would fit).
 * The number takes the tone's colour; `hint` is one short line under it. For a few headline numbers use <StatGrid> + <AutoStat>.
 */
export function KpiStrip({ items, className }: { items: Kpi[]; className?: string }) {
  return (
    <div className={cn('mb-4 overflow-hidden rounded-xl border bg-card', className)}>
      <div className={cn('-mb-px -ml-px grid grid-cols-2 sm:grid-cols-3', items.length % 4 === 0 ? '@4xl:grid-cols-4 print:grid-cols-4' : '@4xl:grid-cols-5 print:grid-cols-5')}>
        {items.map((k) => (
          <div key={k.label} className="border-b border-l px-4 py-3">
            <div className="truncate text-xs font-medium text-muted-foreground">{k.label}</div>
            <div className={cn('mt-1 text-2xl font-semibold leading-none tabular-nums', TEXT[k.tone ?? 'neutral'])}>{k.value}</div>
            <div className="mt-1.5 min-h-4 truncate text-[11px] text-muted-foreground">{k.hint}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
