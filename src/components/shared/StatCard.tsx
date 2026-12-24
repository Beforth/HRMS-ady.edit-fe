import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Sparkline } from '@/components/ui/charts'
import { ActivityIcon, CalendarDaysIcon, CheckCircleIcon, ClockIcon, LaptopIcon, TimerIcon, UsersIcon, XCircleIcon } from '@/components/ui/icons'
import { Progress } from '@/components/ui/progress'
import { InfoTip } from '@/components/ui/tooltip'

export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

// Every class is written out in full so Tailwind can see it.
const CARD: Record<Tone, string> = {
  primary: 'border-primary/20 bg-gradient-to-br from-primary/[0.09] via-card to-card',
  success: 'border-success/25 bg-gradient-to-br from-success/[0.10] via-card to-card',
  warning: 'border-warning/30 bg-gradient-to-br from-warning/[0.12] via-card to-card',
  danger: 'border-destructive/25 bg-gradient-to-br from-destructive/[0.09] via-card to-card',
  info: 'border-info/25 bg-gradient-to-br from-info/[0.10] via-card to-card',
  neutral: 'border-border bg-gradient-to-br from-muted via-card to-card',
}
const BLOB: Record<Tone, string> = { primary: 'bg-primary/10', success: 'bg-success/10', warning: 'bg-warning/15', danger: 'bg-destructive/10', info: 'bg-info/10', neutral: 'bg-foreground/5' }
const ICON: Record<Tone, string> = {
  primary: 'bg-gradient-to-br from-primary to-primary/75 shadow-primary/30',
  success: 'bg-gradient-to-br from-success to-success/75 shadow-success/30',
  warning: 'bg-gradient-to-br from-warning to-warning/75 shadow-warning/30',
  danger: 'bg-gradient-to-br from-destructive to-destructive/75 shadow-destructive/30',
  info: 'bg-gradient-to-br from-info to-info/75 shadow-info/30',
  neutral: 'bg-gradient-to-br from-foreground/80 to-foreground/60 shadow-foreground/20',
}
const SPARK: Record<Tone, string> = { primary: 'text-primary', success: 'text-success', warning: 'text-warning', danger: 'text-destructive', info: 'text-info', neutral: 'text-muted-foreground' }
const BAR: Record<Tone, 'primary' | 'success' | 'warning' | 'danger'> = { primary: 'primary', success: 'success', warning: 'warning', danger: 'danger', info: 'primary', neutral: 'primary' }

/**
 * One number, softly tinted by its colour, with a solid icon tile.
 * `tip` adds an (i) next to the label that explains the number; `hint` is a short line under it; `to` makes the whole card a link.
 * Most pages should use <AutoStat> (below) and <StatGrid>; use this one when you want to choose the icon and colour yourself.
 */
export function StatCard({ icon, tone = 'primary', label, value, unit, hint, tip, to, trend, progress, className }: {
  icon: React.ReactNode; tone?: Tone; label: string; value: React.ReactNode; unit?: string; hint?: React.ReactNode; tip?: React.ReactNode; to?: string; trend?: number[]; progress?: number; className?: string
}) {
  const body = (
    <div className={cn('group relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl border p-3 shadow-sm transition-all sm:gap-3 sm:p-4', CARD[tone], to && 'hover:-translate-y-0.5 hover:shadow-md', className)}>
      <span aria-hidden className={cn('pointer-events-none absolute -right-7 -top-7 size-24 sm:size-28 rounded-full transition-transform duration-500 group-hover:scale-125', BLOB[tone])} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium leading-tight text-muted-foreground sm:text-[13px]">{label}{tip && <InfoTip content={tip} className="ml-1 inline-grid align-text-bottom" />}</div>
          <div className="mt-1.5 truncate text-2xl font-bold leading-none tracking-tight tabular-nums sm:mt-2 sm:text-[32px]">{value}{unit && <span className="ml-1.5 text-sm font-medium text-muted-foreground">{unit}</span>}</div>
        </div>
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl text-white shadow-md sm:size-11 [&_svg]:size-4 sm:[&_svg]:size-5', ICON[tone])}>{icon}</span>
      </div>
      {progress !== undefined && <Progress value={progress} tone={BAR[tone]} aria-label={label} className="relative" />}
      {trend && trend.length > 1 && <div className={cn('relative h-8', SPARK[tone])}><Sparkline data={trend} /></div>}
      {hint && <div className="relative text-xs text-muted-foreground">{hint}</div>}
    </div>
  )
  return to ? <Link to={to} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{body}</Link> : body
}

/** The row of KPI cards at the top of a page. `cols` = how many fit on a wide screen (2, 3, 4 or 5). */
export function StatGrid({ cols = 4, children, className }: { cols?: 2 | 3 | 4 | 5; children: React.ReactNode; className?: string }) {
  const wide = { 2: 'xl:grid-cols-2 xl:[&>*:last-child:nth-child(odd)]:col-span-1', 3: 'xl:grid-cols-3 xl:[&>*:last-child:nth-child(odd)]:col-span-1', 4: 'xl:grid-cols-4', 5: 'xl:grid-cols-5 xl:[&>*:last-child:nth-child(odd)]:col-span-1' }[cols]
  return <div className={cn('mb-4 grid grid-cols-2 gap-2 sm:gap-3 [&>*:last-child:nth-child(odd)]:col-span-2', wide, className)}>{children}</div>
}

/** What a number is about, read from its label: the icon and colour. Lets every page show the same kind of card without choosing each time. */
const AUTO: [RegExp, React.ComponentType, Tone][] = [
  [/reject|absent|fail|inactive|error|no dsr|missing|overdue/i, XCircleIcon, 'danger'],
  [/pending|waiting|late|notice|progress|process|open/i, ClockIcon, 'warning'],
  [/hour|average|avg/i, TimerIcon, 'info'],
  [/approv|present|worked|hired|success|active|submitted|connected|done/i, CheckCircleIcon, 'success'],
  [/leave|day/i, CalendarDaysIcon, 'info'],
  [/asset/i, LaptopIcon, 'info'],
  [/total|people|employee|applicant|record|log|received/i, UsersIcon, 'primary'],
]
/** A StatCard whose icon and colour come from its label. */
export function AutoStat({ label, value, hint, tip, to, tone, icon }: { label: string; value: React.ReactNode; hint?: string; tip?: React.ReactNode; to?: string; tone?: Tone; icon?: React.ReactNode }) {
  const [, Icon, auto] = AUTO.find(([re]) => re.test(label)) ?? [null, ActivityIcon, 'primary' as Tone]
  return <StatCard icon={icon ?? <Icon />} tone={tone ?? auto} label={label} value={value} hint={hint} tip={tip} to={to} />
}
