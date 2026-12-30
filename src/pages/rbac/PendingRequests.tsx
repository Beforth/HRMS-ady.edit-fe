import { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { CheckCircleIcon, XCircleIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface Req { id: number; type: 'role' | 'permission'; target: { id: number; name: string; picture?: string | null }; role: string | null; permission: { code: string; name: string } | null; granted: boolean; reason: string; duration_days: number | null; expires_at: string | null; requested_by: string; requested_at: string }
interface Batch { id: number; target: { id: number; name: string; picture?: string | null }; requested_by: string; reason: string; created_at: string; requests: Req[] }
interface D { batches: Batch[]; single: Req[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function What({ r }: { r: Req }) {
  if (r.type === 'role') return <span>Role <b>{r.role}</b> <span className="text-muted-foreground">(replaces their current role)</span></span>
  const how = r.duration_days ? `for ${r.duration_days} day${r.duration_days === 1 ? '' : 's'}` : r.expires_at ? `until ${fmtDate(r.expires_at)}` : 'always'
  return <span className="flex flex-wrap items-center gap-2"><Badge variant={r.granted ? 'success' : 'danger'}>{r.granted ? 'Allow' : 'Block'}</Badge><b>{r.permission?.name}</b><code className="text-xs text-muted-foreground">{r.permission?.code}</code><span className="text-xs text-muted-foreground">{how}</span></span>
}

export default function PendingRequests() {
  const [d, setD] = useState<D | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<D>('/api/app/rbac/pending/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  async function act(path: string) {
    setBusy(true)
    try { const r = await api<{ message: string }>(path, { method: 'POST', body: {} }); toast.success(r.message); load() } catch (e) { toast.error(msg(e)); load() } finally { setBusy(false) }
  }
  const Buttons = ({ base }: { base: string }) => (
    <span className="flex gap-2">
      <Button size="xs" variant="soft" disabled={busy} onClick={() => void act(`${base}/approve/`)}><CheckCircleIcon /> Approve</Button>
      <Button size="xs" variant="outline" disabled={busy} onClick={() => void act(`${base}/reject/`)}><XCircleIcon /> Reject</Button>
    </span>
  )
  const empty = d && d.batches.length === 0 && d.single.length === 0
  return (
    <>
      <PageHeader title="Pending requests" description="Roles and permissions waiting for someone to accept them. Nothing changes until you approve." />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <div className="grid gap-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>}
      {empty && <EmptyState title="Nothing is waiting." />}
      <div className="grid gap-4">
        {d?.batches.map((b) => (
          <Card key={b.id} className="overflow-hidden p-0">
            <header className="flex flex-wrap items-center gap-3 border-b bg-muted/40 px-4 py-3">
              <Avatar name={b.target.name} src={b.target.picture ?? undefined} size="sm" /><div className="min-w-0"><div className="text-sm font-semibold">{b.target.name}</div><div className="text-xs text-muted-foreground">{b.requests.length} permission{b.requests.length === 1 ? '' : 's'} · asked by {b.requested_by} · {fmtDate(b.created_at)}</div></div>
              <span className="ml-auto"><Buttons base={`/api/app/rbac/batches/${b.id}`} /></span>
            </header>
            {b.reason && <p className="border-b px-4 py-2 text-sm text-muted-foreground">“{b.reason}”</p>}
            <ul className="divide-y">{b.requests.map((r) => <li key={r.id} className="px-4 py-2 text-sm"><What r={r} /></li>)}</ul>
          </Card>
        ))}
        {d && d.single.length > 0 && (
          <Card className="overflow-hidden p-0">
            <h2 className="border-b bg-muted/40 px-4 py-2.5 text-sm font-semibold">Single requests</h2>
            <ul className="divide-y">{d.single.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <Avatar name={r.target.name} src={r.target.picture ?? undefined} size="sm" /><div className="min-w-0 flex-1"><div className="font-medium">{r.target.name}</div><What r={r} />{r.reason && <div className="text-xs text-muted-foreground">“{r.reason}”</div>}<div className="text-xs text-muted-foreground">asked by {r.requested_by} · {fmtDate(r.requested_at)}</div></div>
                <Buttons base={`/api/app/rbac/pending/${r.id}`} />
              </li>
            ))}</ul>
          </Card>
        )}
      </div>
    </>
  )
}
