import { Badge } from '@/components/ui/badge'
import { OutcomeBadge } from '@/components/shared'
import type { LeaveRow } from './types'

const variant = (s: string) =>
  s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : s === 'cancelled' ? 'default' : 'warning'

/** Status plus "Approved at Level N by <name>" for a request that is still moving through the levels. */
export function StatusBadge({ row, showStage = false }: { row: Pick<LeaveRow, 'status' | 'approved_stage_count' | 'approved_stage_by'>; showStage?: boolean }) {
  const pending = row.status.value.startsWith('pending')
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <OutcomeBadge value={row.status.value} variant={variant(row.status.value)} label={pending ? 'Pending' : row.status.label} />
      {showStage && pending && row.approved_stage_count > 0 && (
        <Badge variant="success">Approved at Level {row.approved_stage_count}{row.approved_stage_by && ` by ${row.approved_stage_by}`}</Badge>
      )}
    </span>
  )
}
