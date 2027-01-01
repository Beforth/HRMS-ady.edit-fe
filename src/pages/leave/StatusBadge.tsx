import { ApprovalStatus, OutcomeBadge } from '@/components/shared'
import type { LeaveRow } from './types'

const variant = (s: string) =>
  s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : s === 'cancelled' ? 'default' : 'warning'

export function StatusBadge({ row }: { row: Pick<LeaveRow, 'status' | 'waiting_on' | 'approvals'> }) {
  const s = row.status.value
  return (
    <ApprovalStatus status={s} on={row.waiting_on} approvals={row.approvals}>
      <OutcomeBadge value={s} variant={variant(s)} label={s.startsWith('pending') ? 'Pending' : row.status.label} />
    </ApprovalStatus>
  )
}
