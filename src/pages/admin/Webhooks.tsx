import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { EditIcon, HistoryIcon, KeyIcon, PlusIcon, RefreshIcon, SendIcon, TrashIcon, WebhookIcon } from '@/components/ui/icons'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'
import { SecretOnce } from './WebhookForm'

interface Message { id: number; event: string; name: string; is_active: boolean | null; status: 'pending' | 'sent' | 'failed'; tries: number; http_code: number | null; error: string; created_at: string; sent_at: string | null; can_resend?: boolean }
export interface Webhook { id: number; name: string; url: string; is_active: boolean; secret_end: string; last: Message | null }
interface Messages { rows: Message[]; page: number; page_count: number }

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const what = (m: Message) => (m.event === 'test' ? 'Test message' : `${m.name || 'Employee'} became ${m.is_active ? 'active' : 'inactive'}`)
const Status = ({ m }: { m: Message }) => m.status === 'sent' ? <Badge variant="success">Sent</Badge> : m.status === 'failed' ? <Badge variant="danger">Failed</Badge> : <Badge variant="warning">Sending…</Badge>

function MessagesDialog({ hook, onClose }: { hook: Webhook; onClose: () => void }) {
  const [d, setD] = useState<Messages | null>(null)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(0)
  const load = useCallback(() => api<Messages>(`/api/app/webhooks/${hook.id}/messages/?page=${page}`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))), [hook.id, page])
  useEffect(() => { void load() }, [load])
  // look again only while something is still on its way
  useEffect(() => {
    if (!d?.rows.some((m) => m.status === 'pending')) return
    const t = setTimeout(() => void load(), 3000)
    return () => clearTimeout(t)
  }, [d, load])
  async function again(m: Message) {
    setBusy(m.id)
    try { await api(`/api/app/webhooks/messages/${m.id}/resend/`, { method: 'POST', body: {} }); toast.success('Sending it again.') } catch (e) { toast.error(msg(e)) }
    await load(); setBusy(0)
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-h-[85dvh] max-w-2xl grid-rows-[auto_minmax(0,1fr)_auto]">
        <DialogHeader><DialogTitle>Messages to {hook.name}</DialogTitle><DialogDescription>Newest first. HRMS tries each message 4 times.</DialogDescription></DialogHeader>
        <div className="-mx-2 grid content-start gap-3 overflow-y-auto px-2">
          {error && <Alert variant="danger" title={error} />}
          {!d && !error && <Skeleton className="h-40 w-full" />}
          {d && d.rows.length === 0 && <EmptyState icon={<HistoryIcon />} title="No messages yet." description="They appear here when an employee becomes inactive or active, or when you send a test." />}
          {d && d.rows.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {d.rows.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
                  <div className="min-w-0 flex-1 basis-52">
                    <div className="text-sm font-medium">{what(m)}</div>
                    <div className="text-xs text-muted-foreground tabular-nums">{fmtDayTime(m.created_at)}{m.tries > 1 && ` · ${m.tries} tries`}</div>
                    {m.error && <div className="mt-0.5 text-xs text-destructive">{m.error}{m.http_code ? ` (code ${m.http_code})` : ''}</div>}
                  </div>
                  <Status m={m} />
                  {m.can_resend && <Button size="xs" variant="outline" disabled={busy === m.id} onClick={() => void again(m)}><RefreshIcon /> Send again</Button>}
                </li>
              ))}
            </ul>
          )}
        </div>
        {d && d.page_count > 1 ? <Pagination page={d.page} pageCount={d.page_count} onPageChange={setPage} /> : <span hidden />}
      </DialogContent>
    </Dialog>
  )
}

function NewSecretDialog({ hook, onClose }: { hook: Webhook; onClose: (changed: boolean) => void }) {
  const [secret, setSecret] = useState('')
  const [busy, setBusy] = useState(false)
  async function make() {
    setBusy(true)
    try { setSecret((await api<{ secret: string }>(`/api/app/webhooks/${hook.id}/new-secret/`, { method: 'POST', body: {} })).secret) } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(!!secret) }}>
      {/* a stray click outside must not lose a secret that is shown only once */}
      <DialogContent className="max-w-lg" onInteractOutside={(e) => { if (secret || busy) e.preventDefault() }}>
        <DialogHeader><DialogTitle>{secret ? `New secret for ${hook.name}` : `Make a new secret for ${hook.name}?`}</DialogTitle>
          <DialogDescription>{secret ? 'The old secret has stopped working.' : `The old one stops working straight away. ${hook.name} refuses messages until you paste the new one there.`}</DialogDescription></DialogHeader>
        {secret && <SecretOnce secret={secret} app={hook.name} />}
        <DialogFooter>{secret ? <Button variant="outline" onClick={() => onClose(true)}>I have copied it</Button>
          : <><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void make()}>{busy ? 'Making…' : 'Make new secret'}</Button></>}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Webhooks() {
  const nav = useNavigate()
  const [rows, setRows] = useState<Webhook[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [result, setResult] = useState<Record<number, { connected: boolean; reason: string }>>({})
  const [open, setOpen] = useState<{ kind: 'messages' | 'secret' | 'delete'; hook: Webhook } | null>(null)
  const load = useCallback(() => api<{ rows: Webhook[] }>('/api/app/webhooks/').then((r) => { setRows(r.rows); setError('') }).catch((e) => setError(msg(e))), [])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    if (!rows?.some((h) => h.last?.status === 'pending')) return
    const t = setTimeout(() => void load(), 5000)
    return () => clearTimeout(t)
  }, [rows, load])

  async function act(h: Webhook, path: 'toggle' | 'delete', done: string) {
    setBusy(`${h.id}${path}`)
    try { await api(`/api/app/webhooks/${h.id}/${path}/`, { method: 'POST', body: {} }); toast.success(done); setOpen(null); await load() } catch (e) { toast.error(msg(e)) } finally { setBusy('') }
  }
  async function test(h: Webhook) {
    setBusy(`${h.id}test`)
    setResult((old) => { const next = { ...old }; delete next[h.id]; return next })
    try {
      const r = await api<{ connected: boolean; reason: string }>(`/api/app/webhooks/${h.id}/test/`, { method: 'POST', body: {} })
      setResult((old) => ({ ...old, [h.id]: r })); await load()
    } catch (e) { toast.error(msg(e)) } finally { setBusy('') }
  }
  const add = <Button onClick={() => nav('/webhooks/new')}><PlusIcon /> Add app</Button>
  return (
    <>
      <PageHeader title="Webhooks" description="Other apps HRMS tells when an employee becomes inactive or active again." actions={rows?.length ? add : undefined} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!rows && !error && <div className="grid gap-3"><Skeleton className="h-36 w-full" /><Skeleton className="h-36 w-full" /></div>}
      {rows?.length === 0 && <Card className="p-6"><EmptyState icon={<WebhookIcon />} title="No apps yet." description="Add an app, such as Marketing, and HRMS will tell it when someone leaves or comes back." action={add} /></Card>}
      <div className="grid gap-3">
        {rows?.map((h) => {
          const r = result[h.id]
          return (
            <Card key={h.id} className="grid gap-3 p-4">
              <div className="flex items-start gap-3.5">
                <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${h.is_active ? 'bg-primary-soft text-primary' : 'bg-muted text-muted-foreground'}`}><WebhookIcon className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold leading-snug">{h.name}</h2><Badge variant={h.is_active ? 'success' : 'default'}>{h.is_active ? 'On' : 'Off'}</Badge></div>
                  <div className="break-all font-mono text-xs text-muted-foreground">{h.url}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                    {h.last ? <><Status m={h.last} /><span>{what(h.last)}</span><span className="text-muted-foreground tabular-nums">{fmtDayTime(h.last.created_at)}</span></> : <span className="text-muted-foreground">No messages sent yet</span>}
                  </div>
                </div>
              </div>
              {r && <Alert variant={r.connected ? 'success' : 'danger'} title={r.connected ? 'Connected' : 'Failed'}>{r.connected ? `${h.name} got the test message.` : r.reason}</Alert>}
              <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                <Button size="sm" variant="outline" disabled={!!busy} loading={busy === `${h.id}test`} onClick={() => void test(h)}>{busy !== `${h.id}test` && <SendIcon />} Send test</Button>
                <Button size="sm" variant="outline" onClick={() => setOpen({ kind: 'messages', hook: h })}><HistoryIcon /> Messages</Button>
                <Button size="sm" variant="outline" onClick={() => setOpen({ kind: 'secret', hook: h })}><KeyIcon /> New secret</Button>
                <span className="text-xs text-muted-foreground">Secret ends in <span className="font-mono">{h.secret_end}</span></span>
                <div className="ml-auto flex items-center">
                  <Button size="xs" variant="ghost" disabled={!!busy} onClick={() => void act(h, 'toggle', h.is_active ? `${h.name} turned off.` : `${h.name} turned on.`)}>{h.is_active ? 'Turn off' : 'Turn on'}</Button>
                  <Button size="xs" variant="ghost" title="Edit" aria-label={`Edit ${h.name}`} onClick={() => nav(`/webhooks/${h.id}/edit`)}><EditIcon /></Button>
                  <Button size="xs" variant="ghost" title="Delete" aria-label={`Delete ${h.name}`} onClick={() => setOpen({ kind: 'delete', hook: h })}><TrashIcon /></Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      {open?.kind === 'messages' && <MessagesDialog hook={open.hook} onClose={() => { setOpen(null); void load() }} />}
      {open?.kind === 'secret' && <NewSecretDialog hook={open.hook} onClose={(c) => { setOpen(null); if (c) void load() }} />}
      <Dialog open={open?.kind === 'delete'} onOpenChange={(o) => { if (!o && !busy) setOpen(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{open?.hook.name}”?</DialogTitle><DialogDescription>HRMS stops telling this app about employees, and its message history is deleted. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={!!busy} onClick={() => setOpen(null)}>Cancel</Button><Button variant="destructive" disabled={!!busy} onClick={() => open && void act(open.hook, 'delete', 'App deleted.')}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
