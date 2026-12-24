import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { SearchIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface State { today: string; statuses: { value: string; label: string }[]; employees: { id: number; name: string; department: string }[] }

export default function BulkMark() {
  const [s, setS] = useState<State | null>(null)
  const [error, setError] = useState('')
  const [date, setDate] = useState('')
  const [status, setStatus] = useState('')
  const [tIn, setTIn] = useState('')
  const [tOut, setTOut] = useState('')
  const [reason, setReason] = useState('')
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [skipped, setSkipped] = useState<string[]>([])

  useEffect(() => { api<State>('/api/app/attendance/bulk-mark/').then((r) => { setS(r); setDate(r.today) }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])

  const shown = useMemo(() => (s?.employees ?? []).filter((e) => !q.trim() || `${e.name} ${e.department}`.toLowerCase().includes(q.trim().toLowerCase())), [s, q])
  const allShown = shown.length > 0 && shown.every((e) => picked.has(e.id))
  const toggleShown = (on: boolean) => setPicked((p) => { const n = new Set(p); shown.forEach((e) => (on ? n.add(e.id) : n.delete(e.id))); return n })
  const toggle = (id: number) => setPicked((p) => { const n = new Set(p); if (!n.delete(id)) n.add(id); return n })

  async function submit() {
    setFormError(''); setSkipped([])
    if (!date) return setFormError('Date is required')
    if (!status) return setFormError('Status is required')
    if (picked.size === 0) return setFormError('At least one employee must be selected')
    setBusy(true)
    try {
      const r = await api<{ message: string; skipped: string[] }>('/api/app/attendance/bulk-mark/', {
        method: 'POST', body: { date, status, employees: [...picked], check_in_time: tIn, check_out_time: tOut, reason } })
      toast.success(r.message); setSkipped(r.skipped); setPicked(new Set())
    } catch (e) { setFormError(e instanceof Error ? e.message : 'Something went wrong.') } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Bulk Mark Attendance" description="Mark many employees for one day. This overwrites the status already saved for that day." />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!s && !error && <Skeleton className="h-64 w-full" />}
      {s && (
        <div className="grid gap-4">
          <Card className="grid gap-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="Date" required htmlFor="bm-date"><Input id="bm-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Field label="Status" required htmlFor="bm-status">
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="bm-status" aria-label="Status"><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>{s.statuses.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Check-in time (optional)" htmlFor="bm-in"><Input id="bm-in" type="time" value={tIn} onChange={(e) => setTIn(e.target.value)} /></Field>
              <Field label="Check-out time (optional)" htmlFor="bm-out"><Input id="bm-out" type="time" value={tOut} onChange={(e) => setTOut(e.target.value)} /></Field>
            </div>
            <Field label="Reason (optional)" htmlFor="bm-reason"><Input id="bm-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this marked by hand?" /></Field>
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
              <div className="grid min-w-60 flex-1 gap-1.5 sm:max-w-sm"><label htmlFor="bm-q" className="text-[13px] font-medium">Employees</label><Input id="bm-q" leftIcon={<SearchIcon />} placeholder="Search name or department" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <div className="text-sm text-muted-foreground">{picked.size} selected</div>
            </div>
            <div className="max-h-[28rem] overflow-auto">
              <Table>
                <TableHeader><TableRow><TableHead className="w-10"><Checkbox aria-label="Select everyone shown" checked={allShown} onCheckedChange={(v) => toggleShown(v === true)} /></TableHead><TableHead>Employee</TableHead><TableHead>Department</TableHead></TableRow></TableHeader>
                <TableBody>
                  {shown.map((e) => (
                    <TableRow key={e.id} className="cursor-pointer" onClick={() => toggle(e.id)}>
                      <TableCell onClick={(ev) => ev.stopPropagation()}><Checkbox aria-label={`Select ${e.name}`} checked={picked.has(e.id)} onCheckedChange={() => toggle(e.id)} /></TableCell>
                      <TableCell className="font-medium">{e.name}</TableCell>
                      <TableCell className="text-muted-foreground">{e.department || '—'}</TableCell>
                    </TableRow>
                  ))}
                  {shown.length === 0 && <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">No employees found.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          </Card>

          {formError && <Alert variant="danger" title={formError} />}
          {skipped.length > 0 && <Alert variant="warning" title="Some people were skipped and left as they were">{skipped.join(' ')}</Alert>}
          <div><Button disabled={busy} onClick={() => void submit()}>{busy ? 'Marking…' : `Mark attendance${picked.size ? ` for ${picked.size}` : ''}`}</Button></div>
        </div>
      )}
    </>
  )
}
