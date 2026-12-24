import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { download } from '@/lib/api'

const FORMATS = [
  { value: 'csv', label: 'CSV', note: 'Comma-separated file.', file: 'Attendance.csv' },
  { value: 'xlsx', label: 'Excel', note: 'XLSX spreadsheet.', file: 'Attendance.xlsx' },
  { value: 'grid', label: 'Excel grid', note: 'One row per employee, dates across the top (31 days at most).', file: 'Attendance grid.xlsx' },
]

/** Downloads the records that match the filters on the page (the classic export builds the file). */
export default function AttendanceExport({ filters, onClose }: { filters: Record<string, string>; onClose: () => void }) {
  const [format, setFormat] = useState('csv')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    setBusy(true); setError('')
    try { await download('/attendance/export/', new URLSearchParams({ format, ...filters }), FORMATS.find((f) => f.value === format)!.file); toast.success('Export downloaded.'); onClose() }
    catch (e) { setError(e instanceof Error ? e.message : 'Export failed.'); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Export attendance</DialogTitle><DialogDescription>Uses the search, dates and status you have set on the page.</DialogDescription></DialogHeader>
        <div className="grid gap-2">
          {FORMATS.map((f) => (
            <label key={f.value} className="flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm has-[:checked]:border-primary">
              <input type="radio" name="att-format" className="mt-1" checked={format === f.value} onChange={() => setFormat(f.value)} />
              <span><b>{f.label}</b><br /><span className="text-muted-foreground">{f.note}</span></span>
            </label>
          ))}
        </div>
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy} onClick={() => void go()}>{busy ? 'Preparing…' : 'Download'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
