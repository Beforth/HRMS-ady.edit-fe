import { TruncatedText } from '@/components/ui/tooltip'
import { AutoStat, Disclosure } from '@/components/shared'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { CopyIcon, EyeIcon, XIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'

interface Row { id: number; timestamp: string | null; created_at: string; identifier: string; employee: { id: number; name: string; emp_id: string } | null; log_type: string; status: string; status_label: string; error: string; payload: string }
interface L { rows: Row[]; total: number; page: number; pages: number; stats: { total: number; success: number; failed: number }; connected: { id: number; name: string; emp_id: string; logs: number }[]; statuses: { value: string; label: string }[]; webhook_url: string }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const ANY = '__any__'
const copy = (t: string) => { void navigator.clipboard?.writeText(t).then(() => toast.success('Copied.'), () => toast.error('Could not copy.')) }
const SAMPLE = '{\n  "employee_id": "EMP101",\n  "timestamp": "2026-06-17T09:05:00Z",\n  "log_type": "in"\n}'

export default function MachineLogs() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<L | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [view, setView] = useState<Row | null>(null)
  const qs = sp.toString()
  const load = useCallback(() => { api<L>(`/api/app/logs/machine/?${qs}`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [qs])
  useEffect(load, [load])
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  const filtered = ['q', 'status', 'date'].some((k) => sp.get(k))
  return (
    <>
      <PageHeader title="Attendance Logs" description="Check-ins sent by the attendance machine. Only superusers can see this page." />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <Skeleton className="h-96 w-full" />}
      {d && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <AutoStat label="Logs received" value={d.stats.total} />
            <AutoStat label="Worked" value={d.stats.success} />
            <AutoStat label="Failed" value={d.stats.failed} />
          </div>
          <div className="mb-4 grid gap-3 xl:grid-cols-2">
            <Disclosure title="How the machine connects">
              <div className="mt-3 grid gap-2 text-sm"><p className="text-xs text-muted-foreground">POST JSON to this address. Send "employee_id" or "email"; "log_type" is "in" or "out"; a unix timestamp also works.</p>
                <div className="flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1.5 text-xs">{d.webhook_url}</code><Button size="xs" variant="outline" aria-label="Copy address" onClick={() => copy(d.webhook_url)}><CopyIcon /></Button></div>
                <pre className="overflow-x-auto rounded-md bg-muted px-2 py-1.5 text-xs">{SAMPLE}</pre></div></Disclosure>
            <Disclosure title={<>Connected people ({d.connected.length})</>}>
              <ul className="mt-3 grid max-h-56 gap-1 overflow-y-auto text-sm">{d.connected.map((c) => <li key={c.id} className="flex justify-between rounded bg-muted/40 px-2.5 py-1"><span>{c.name} <span className="text-xs text-muted-foreground">{c.emp_id}</span></span><Badge variant="success">{c.logs} logs</Badge></li>)}
                {d.connected.length === 0 && <li className="text-muted-foreground">Nobody has a successful log yet.</li>}</ul></Disclosure>
          </div>
          <form className="mb-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); set('q', q.trim()) }}>
            <Input aria-label="Search logs" placeholder="Search ID, name or error" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
            <Select value={sp.get('status') || ANY} onValueChange={(v) => set('status', v === ANY ? '' : v)}><SelectTrigger className="w-48" aria-label="Status"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={ANY}>Any status</SelectItem>{d.statuses.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent></Select>
            <label className="grid gap-0.5 text-xs text-muted-foreground">Swipe date<Input type="date" value={sp.get('date') ?? ''} onChange={(e) => set('date', e.target.value)} /></label>
            <Button type="submit" variant="outline">Search</Button>
            {filtered && <Button type="button" variant="ghost" onClick={() => { setQ(''); setSp({}, { replace: true }) }}><XIcon /> Clear</Button>}
          </form>
          {d.rows.length === 0 ? <EmptyState title="No logs match." /> : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto"><Table>
                <TableHeader><TableRow><TableHead>Swipe time</TableHead><TableHead>Sent as</TableHead><TableHead>Person</TableHead><TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Payload</TableHead></TableRow></TableHeader>
                <TableBody>{d.rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap"><div className="font-medium">{r.timestamp ? fmtDayTime(r.timestamp) : '—'}</div><div className="text-xs text-muted-foreground">received {fmtDayTime(r.created_at)}</div></TableCell>
                    <TableCell className="font-mono text-xs">{r.identifier || '—'}</TableCell>
                    <TableCell>{r.employee ? <>{r.employee.name}<div className="text-xs text-muted-foreground">{r.employee.emp_id}</div></> : <span className="text-muted-foreground">not found</span>}</TableCell>
                    <TableCell>{r.log_type ? <Badge variant={r.log_type === 'in' ? 'info' : 'warning'}>{r.log_type === 'in' ? 'Check in' : 'Check out'}</Badge> : '—'}</TableCell>
                    <TableCell><Badge variant={r.status === 'success' ? 'success' : 'danger'} dot>{r.status_label}</Badge>{r.error && <TruncatedText className="mt-0.5 max-w-64 text-xs text-destructive">{r.error}</TruncatedText>}</TableCell>
                    <TableCell className="text-right"><Button size="xs" variant="ghost" title="View payload" aria-label={`View payload of log ${r.id}`} disabled={!r.payload} onClick={() => setView(r)}><EyeIcon /></Button></TableCell>
                  </TableRow>))}
                </TableBody>
              </Table></div>
              <div className="border-t p-3"><Pagination page={d.page} pageCount={d.pages} onPageChange={(p) => set('page', String(p))} /></div>
            </Card>
          )}
        </>
      )}
      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setView(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Payload of log {view?.id}</DialogTitle><DialogDescription>Exactly what the machine sent.</DialogDescription></DialogHeader>
          <pre className="max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs">{(() => { try { return JSON.stringify(JSON.parse(view?.payload ?? ''), null, 2) } catch { return view?.payload } })()}</pre>
          <DialogFooter><Button variant="outline" onClick={() => setView(null)}>Close</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}
