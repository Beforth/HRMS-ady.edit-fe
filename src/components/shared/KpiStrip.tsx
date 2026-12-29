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
      {/* Flex, not a grid: the last row stretches, so 7 numbers never leave an empty hole. */}
      <div className="-mb-px -ml-px flex flex-wrap">
        {items.map((k) => (
          <div key={k.label} className="grow basis-32 border-b border-l px-4 py-3">
            <div className="truncate text-xs font-medium text-muted-foreground">{k.label}</div>
            <div className={cn('mt-1 text-2xl font-semibold leading-none tabular-nums', TEXT[k.tone ?? 'neutral'])}>{k.value}</div>
            <div className="mt-1.5 min-h-4 truncate text-[11px] text-muted-foreground">{k.hint}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
