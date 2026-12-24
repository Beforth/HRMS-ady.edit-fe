import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'

interface Row { leave_type: string; label: string; quota: string; is_unlimited: boolean }

export default function LeaveSettings() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<{ rows: Row[] }>('/api/app/settings/leave/').then((r) => setRows(r.rows)).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])
  const patch = (i: number, p: Partial<Row>) => setRows((rs) => (rs ?? []).map((r, j) => (j === i ? { ...r, ...p } : r)))
  async function save() {
    setBusy(true); setError('')
    try { const r = await api<{ message: string }>('/api/app/settings/leave/save/', { method: 'POST', body: { policies: rows } }); toast.success(r.message) } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.') } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Leave Settings" description="How many days of each leave type a person gets every year." />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!rows && !error && <Skeleton className="h-48 w-full" />}
      {rows && (
        <Card className="overflow-hidden p-0">
          <Table><TableHeader><TableRow><TableHead>Leave type</TableHead><TableHead className="w-40">Days per year</TableHead><TableHead className="w-32">No limit</TableHead></TableRow></TableHeader>
            <TableBody>{rows.map((r, i) => (
              <TableRow key={r.leave_type}><TableCell className="font-medium">{r.label}</TableCell>
                <TableCell><Input type="number" min={0} step="0.5" aria-label={`${r.label} days per year`} value={r.quota} disabled={r.is_unlimited} onChange={(e) => patch(i, { quota: e.target.value })} /></TableCell>
                <TableCell><Checkbox aria-label={`${r.label} has no limit`} checked={r.is_unlimited} onCheckedChange={(v) => patch(i, { is_unlimited: v === true })} /></TableCell></TableRow>
            ))}</TableBody></Table>
          <div className="flex justify-end border-t p-3"><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></div>
        </Card>
      )}
    </>
  )
}
