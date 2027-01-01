import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CheckIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { fmtDate } from '@/lib/format'
import type { ExpenseRow } from './types'
import { OutcomeBadge, ApprovalStatus } from '@/components/shared'

export const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const tone = (s: string) => (s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : 'warning')

/** Expense History table: one row per day, the seven amount columns and the total, like the paper voucher. */
export function ExpenseTable({ rows, fields, showEmployee, onAct }: {
  rows: ExpenseRow[]
  fields: { key: string; label: string }[]
  showEmployee: boolean
  onAct: (kind: 'approve' | 'reject' | 'delete', r: ExpenseRow) => void
}) {
  const actions = rows.some((r) => r.can_approve || r.can_delete)
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            {showEmployee && <TableHead>Employee</TableHead>}
            <TableHead>Tour / Work</TableHead>
            {fields.map((f) => <TableHead key={f.key} className="max-w-20 whitespace-normal text-right leading-tight">{f.label}</TableHead>)}
            <TableHead className="text-right">Total</TableHead>
            <TableHead>Status</TableHead>
            {actions && <TableHead className="text-right">Action</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="whitespace-nowrap font-medium">{fmtDate(r.date)}</TableCell>
              {showEmployee && <TableCell><div className="font-medium">{r.employee.name}</div><div className="text-xs text-muted-foreground">{r.employee.emp_id || 'Staff'}</div></TableCell>}
              <TableCell className="min-w-44">
                <div className="font-medium">{r.tour_destination || r.description || '—'}</div>
                {r.tour_destination && r.description && <div className="text-xs text-muted-foreground">{r.description}</div>}
                {r.company_name && <div className="text-xs text-muted-foreground">{r.company_name}</div>}
              </TableCell>
              {fields.map((f) => <TableCell key={f.key} className="whitespace-nowrap text-right tabular-nums">{r.amounts[f.key] ? money(r.amounts[f.key]) : <span className="text-muted-foreground">—</span>}</TableCell>)}
              <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">{money(r.total)}</TableCell>
              <TableCell className="whitespace-nowrap" title={r.status.value === 'rejected' ? r.rejection_reason || 'Rejected' : r.status.label}>
                <ApprovalStatus status={r.status.value} on={r.waiting_on} approvals={r.approvals}><OutcomeBadge value={r.status.value} variant={tone(r.status.value)} label={r.status.label} /></ApprovalStatus>
              </TableCell>
              {actions && (
                <TableCell className="whitespace-nowrap text-right">
                  {r.can_approve && <Button size="xs" variant="ghost" title="Approve" onClick={() => onAct('approve', r)}><CheckIcon /></Button>}
                  {r.can_approve && <Button size="xs" variant="ghost" title="Reject" onClick={() => onAct('reject', r)}><XIcon /></Button>}
                  {r.can_delete && <Button size="xs" variant="ghost" title="Delete" onClick={() => onAct('delete', r)}><TrashIcon /></Button>}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
