import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

const TONE = {
  success: 'border-success/75 text-success',
  danger: 'border-destructive/75 text-destructive',
  muted: 'border-muted-foreground/55 text-muted-foreground',
}

/** An approval outcome as a rubber stamp: Approved, Rejected, Cancelled. Slightly crooked, like it was pressed by hand. */
export function Stamp({ tone, children, className }: { tone: keyof typeof TONE; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-block -rotate-2 select-none whitespace-nowrap rounded-[3px] border-2 px-1.5 py-px text-[10.5px] font-extrabold uppercase leading-4 tracking-[0.14em] opacity-90 outline outline-1 -outline-offset-[4px] outline-current/40', TONE[tone], className)}>
      {children}
    </span>
  )
}

const OUTCOME: Record<string, keyof typeof TONE> = { approved: 'success', rejected: 'danger', cancelled: 'muted', canceled: 'muted', declined: 'danger' }

/** The status chip for anything that gets approved or rejected: a stamp for the final outcomes, the normal badge for the rest (Pending, Active …). */
export function OutcomeBadge({ value, label, variant, dot }: { value: string; label: React.ReactNode; variant?: React.ComponentProps<typeof Badge>['variant']; dot?: boolean }) {
  const tone = OUTCOME[value.toLowerCase()]
  return tone ? <Stamp tone={tone}>{label}</Stamp> : <Badge variant={variant} dot={dot}>{label}</Badge>
}
