import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Segmented } from '@/components/ui/segmented'
import { toast } from '@/components/ui/toast'
import { download } from '@/lib/api'

/** The 13 columns the classic export offers (keys match `leave_export`). */
const COLUMNS: [string, string][] = [
  ['employee_name', 'Employee name'], ['emp_id', 'Employee ID'], ['department', 'Department'], ['leave_type', 'Leave type'], ['concept', 'Concept'], ['applied_for', 'Applied for'],
  ['number_of_days', 'Duration (days)'], ['from_date', 'From date'], ['to_date', 'To date'], ['status', 'Status'], ['current_approver', 'Current approver'], ['reason', 'Reason'], ['created_at', 'Applied date'],
]

/** Downloads the leave requests that match the filters on the page. The classic export builds the file and applies the same "who may see what" rule. */
export default function LeaveExport({ filters, onClose }: { filters: Record<string, string>; onClose: () => void }) {
  const [format, setFormat] = useState('csv')
  const [cols, setCols] = useState<Set<string>>(new Set(COLUMNS.map(([k]) => k)))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toggle = (k: string) => setCols((s) => { const n = new Set(s); if (!n.delete(k)) n.add(k); return n })
  async function go() {
    setBusy(true); setError('')
    const body = new URLSearchParams({ format, ...filters })
    COLUMNS.forEach(([k]) => { if (cols.has(k)) body.append('columns', k) })
    try { await download('/leave/export/', body, format === 'excel' ? 'Leave requests.xlsx' : 'Leave requests.csv'); toast.success('Export downloaded.'); onClose() }
    catch (e) { setError(e instanceof Error ? e.message : 'Export failed.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Export leave requests</DialogTitle><DialogDescription>Uses the search, status, type and dates set on the page. You get the requests you are allowed to see.</DialogDescription></DialogHeader>
        <Segmented value={format} onValueChange={setFormat} options={[{ value: 'csv', label: 'CSV' }, { value: 'excel', label: 'Excel' }]} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border p-3">
          {COLUMNS.map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 text-sm"><Checkbox checked={cols.has(k)} onCheckedChange={() => toggle(k)} />{label}</label>
          ))}
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy || cols.size === 0} onClick={() => void go()}>{busy ? 'Preparing…' : 'Download'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
