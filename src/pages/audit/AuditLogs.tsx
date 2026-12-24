import { Disclosure } from '@/components/shared'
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
import { toast } from '@/components/ui/toast'
import { DownloadIcon, ShieldIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { api, download } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'

interface Row { id: number; time: string; user_id: number | null; user: string; username: string; action: string; resource: string; object_id: string; object_repr: string; message: string; ip: string; path: string; method: string; risk: '' | 'high' | 'medium' }
interface L { rows: Row[]; total: number; page: number; pages: number; latest_id: number; actions: { value: string; label: string }[]; resources: string[] }
interface Detail { log: Row; changes: { field: string; before: string; after: string }[]; notes: string[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const ANY = '__any__'
const TONE: Record<string, 'info' | 'success' | 'warning' | 'danger' | 'default'> = { login: 'info', logout: 'default', create: 'success', update: 'warning', delete: 'danger', approve: 'success', reject: 'danger', view: 'info' }

export default function AuditLogs() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<L | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [open, setOpen] = useState<Detail | null>(null)
  const [pruneN, setPruneN] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [fresh, setFresh] = useState(0)
  const qs = sp.toString()
  const load = useCallback(() => { api<L>(`/api/app/logs/audit/?${qs}`).then((r) => { setD(r); setFresh(0); setError('') }).catch((e) => setError(msg(e))) }, [qs])
  useEffect(load, [load])
  // "N new events": every 30 s (tab visible) ask how many matching entries are newer than the newest one on screen
  const latest = d?.latest_id
  useEffect(() => {
    if (latest === undefined) return
    const t = setInterval(() => {
      if (document.hidden) return
      const n = new URLSearchParams(qs); n.delete('page'); n.set('since_id', String(latest))
      api<{ count: number }>(`/api/app/logs/audit/?${n}`).then((r) => setFresh(r.count)).catch(() => {})
    }, 30000)
    return () => clearInterval(t)
  }, [latest, qs])
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  const filtered = ['q', 'action', 'resource', 'user', 'date_from', 'date_to', 'sensitive', 'object_id'].some((k) => sp.get(k))
  async function show(id: number) { try { setOpen(await api<Detail>(`/api/app/logs/audit/${id}/`)) } catch (e) { toast.error(msg(e)) } }
  async function doPrune() {
    setBusy(true)
    try { await api('/api/app/logs/audit/prune/', { method: 'POST', body: { count: Number(pruneN) } }); toast.success('Oldest entries deleted.'); setConfirm(false); setPruneN(''); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  async function csv() {
    const n = new URLSearchParams(sp); n.delete('page'); n.set('export', 'csv')
    try { await download(`/audit-logs/?${n}`, new URLSearchParams(), 'Audit Logs.csv'); toast.success('Download started.') } catch (e) { toast.error(msg(e)) }
  }
  let lastDay = ''
  return (
    <>
      <PageHeader title="Audit Logs" description="Who did what, and when. Only superusers can see this page." actions={
        <span className="flex gap-2"><Button variant="outline" onClick={() => void csv()}><DownloadIcon /> Download CSV</Button></span>} />
      {fresh > 0 && <button type="button" onClick={load} className="mb-3 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground shadow-sm">{fresh} new event{fresh > 1 ? 's' : ''} — click to load</button>}
      <form className="mb-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); set('q', q.trim()) }}>
        <Input aria-label="Search logs" placeholder="Search words: name, page, message…" value={q} onChange={(e) => setQ(e.target.value)} className="w-72" />
        <Select value={sp.get('action') || ANY} onValueChange={(v) => set('action', v === ANY ? '' : v)}><SelectTrigger className="w-36" aria-label="Action"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ANY}>Any action</SelectItem>{(d?.actions ?? []).map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent></Select>
        <Select value={sp.get('resource') || ANY} onValueChange={(v) => set('resource', v === ANY ? '' : v)}><SelectTrigger className="w-44" aria-label="Resource"><SelectValue /></SelectTrigger>
          <SelectContent className="max-h-72"><SelectItem value={ANY}>Any resource</SelectItem>{(d?.resources ?? []).map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select>
        <label className="grid gap-0.5 text-xs text-muted-foreground">From<Input type="date" value={sp.get('date_from') ?? ''} onChange={(e) => set('date_from', e.target.value)} /></label>
        <label className="grid gap-0.5 text-xs text-muted-foreground">To<Input type="date" value={sp.get('date_to') ?? ''} onChange={(e) => set('date_to', e.target.value)} /></label>
        <Button type="button" variant={sp.get('sensitive') ? 'primary' : 'outline'} onClick={() => set('sensitive', sp.get('sensitive') ? '' : '1')}><ShieldIcon /> Sensitive only</Button>
        <Button type="submit" variant="outline">Search</Button>
        {filtered && <Button type="button" variant="ghost" onClick={() => { setQ(''); setSp({}, { replace: true }) }}><XIcon /> Clear</Button>}
      </form>
      {error && <Alert variant="danger" title={error} />}
      {!d && !error && <Skeleton className="h-96 w-full" />}
      {d && d.rows.length === 0 && <EmptyState title="No entries match." />}
      {d && d.rows.length > 0 && (
        <Card className="overflow-hidden">
          <ul className="divide-y">
            {d.rows.map((r) => {
              const day = r.time.slice(0, 10)
              const head = day !== lastDay ? ((lastDay = day), true) : false
              return (
                <li key={r.id}>
                  {head && <div className="bg-muted/50 px-4 py-1.5 text-xs font-semibold text-muted-foreground">{new Date(r.time).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>}
                  <button className="grid w-full grid-cols-[4.5rem_1fr] items-start gap-x-3 gap-y-1 px-4 py-2.5 text-left hover:bg-muted/40 sm:grid-cols-[4.5rem_11rem_6rem_1fr_auto]" onClick={() => void show(r.id)}>
                    <span className="text-xs text-muted-foreground">{fmtDayTime(r.time).slice(-5)}</span>
                    <span className="truncate text-sm font-medium">{r.user}</span>
                    <span><Badge variant={TONE[r.action] ?? 'default'}>{r.action}</Badge></span>
                    <span className="min-w-0 text-sm"><span className="text-muted-foreground">{r.resource}{r.object_repr ? ` · ${r.object_repr}` : ''}</span><span className="block truncate">{r.message || r.path}</span></span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">{r.risk && <Badge variant={r.risk === 'high' ? 'danger' : 'warning'}>{r.risk}</Badge>}{r.ip}</span>
                  </button>
                </li>)
            })}
          </ul>
          <div className="border-t p-3"><Pagination page={d.page} pageCount={d.pages} onPageChange={(p) => set('page', String(p))} /></div>
        </Card>
      )}
      {d && (
        <Disclosure className="mt-4" title="Delete the oldest entries (cannot be undone)">
          <div className="mt-3 flex flex-wrap items-end gap-2"><label className="grid gap-0.5 text-xs text-muted-foreground">How many of the oldest to delete<Input type="number" min={1} className="w-48" placeholder="e.g. 500" value={pruneN} onChange={(e) => setPruneN(e.target.value)} /></label>
            <Button variant="destructive" disabled={!(Number(pruneN) > 0)} onClick={() => setConfirm(true)}><TrashIcon /> Delete…</Button></div></Disclosure>
      )}
      <Dialog open={!!open} onOpenChange={(o) => { if (!o) setOpen(null) }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{open?.log.action} · {open?.log.resource || 'event'}</DialogTitle><DialogDescription>{open && `${fmtDayTime(open.log.time)} · ${open.log.user}${open.log.ip ? ` · ${open.log.ip}` : ''}`}</DialogDescription></DialogHeader>
          {open && (
            <div className="grid gap-3 text-sm">
              {open.log.risk && <Alert variant={open.log.risk === 'high' ? 'danger' : 'warning'} title={`${open.log.risk} risk`} />}
              {open.changes.length > 0 && <table className="w-full text-left text-sm"><thead><tr className="text-xs text-muted-foreground"><th className="py-1">Field</th><th>Before</th><th>After</th></tr></thead>
                <tbody>{open.changes.map((c, i) => <tr key={i} className="border-t"><td className="py-1.5 pr-2 font-medium">{c.field}</td><td className="pr-2 text-destructive">{c.before || '—'}</td><td className="text-success">{c.after || '—'}</td></tr>)}</tbody></table>}
              {open.notes.map((n, i) => <p key={i}>{n}</p>)}
              <dl className="grid gap-1 rounded-lg bg-muted/40 p-3 text-xs sm:grid-cols-[7rem_1fr]">
                <dt className="text-muted-foreground">Record</dt><dd>{open.log.object_repr || '—'} {open.log.object_id && `(#${open.log.object_id})`}</dd>
                <dt className="text-muted-foreground">Request</dt><dd className="break-all">{open.log.method} {open.log.path}</dd></dl>
            </div>)}
          <DialogFooter><Button variant="outline" onClick={() => setOpen(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={confirm} onOpenChange={(o) => { if (!o && !busy) setConfirm(false) }}>
        <DialogContent><DialogHeader><DialogTitle>Delete the oldest {pruneN} entries?</DialogTitle><DialogDescription>They are removed for good. One new entry records that you did this.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setConfirm(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void doPrune()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}
