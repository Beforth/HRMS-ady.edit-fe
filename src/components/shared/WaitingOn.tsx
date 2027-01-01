import { Badge } from '@/components/ui/badge'

/** Who a pending request is waiting for. `level` is null when the request has no levels (resignations). */
export interface Waiting { level: number | null; names: string[] }

const SHOWN = 2

/** One pill: "Pending · Level 1 · Name / Name". More than two names end in "+N more", all of them on hover. */
export function WaitingOn({ on, prefix = 'Pending' }: { on: Waiting; prefix?: string }) {
  const more = on.names.length - SHOWN
  const who = on.names.slice(0, SHOWN).join(' / ') + (more > 0 ? ` +${more} more` : '')
  return <Badge variant="warning" title={more > 0 ? on.names.join(' / ') : undefined}>{[prefix, on.level !== null && `Level ${on.level}`, who || 'No approver set'].filter(Boolean).join(' · ')}</Badge>
}

/** The status of anything that gets approved: who it waits for, or who approved it. `children` is the normal badge for
 *  every other status. `approvals` holds one name per approved level, level 1 first. */
export function ApprovalStatus({ status, on, approvals = [], children }: { status: string; on?: Waiting | null; approvals?: string[]; children: React.ReactNode }) {
  const last = approvals.at(-1)
  const levels = approvals.length > 1 ? approvals.map((n, i) => `Level ${i + 1}: ${n}`).join(', ') : undefined
  if (status === 'approved' && last) return <Badge variant="success" title={levels}>Approved · {last}</Badge>
  if (!on) return children
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <WaitingOn on={on} />
      {last && <Badge variant="success" title={levels}>Level {approvals.length} approved · {last}</Badge>}
    </span>
  )
}
