import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { CopyIcon, EditIcon, InboxIcon, PlusIcon, TrashIcon, UsersIcon, WebhookIcon, XIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'
import { MultiPick } from '@/pages/approvals/MultiPick'
import { msg } from './FormsList'

interface D {
  form: { id: number; title: string; description: string; slug: string; is_active: boolean; response_count: number; schema: { id: string; label: string; type: string; required?: boolean }[] }
  can_edit: boolean; can_delete: boolean; can_view_responses: boolean
  submit_url: string; sample_body: string
  columns: { id: string; label: string }[]; latest: { id: number; submitted_at: string; cells: (string | number)[] }[]
  assignments: { user_id: number; name: string; username: string; notify: boolean; assigned_by: string }[]
  webhooks: { id: number; url: string; method: string }[]
}
const copy = (t: string) => { void navigator.clipboard?.writeText(t).then(() => toast.success('Copied.'), () => toast.error('Could not copy.')) }

export default function FormDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [d, setD] = useState<D | null>(null)
  const [error, setError] = useState('')
  const [dlg, setDlg] = useState<'people' | 'hook' | 'delete' | null>(null)
  const [people, setPeople] = useState<{ id: number; name: string; username: string }[] | null>(null)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [hook, setHook] = useState({ url: '', method: 'POST', headers: '' })
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<D>(`/api/app/forms/${id}/`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [id])
  useEffect(load, [load])
  async function run(path: string, body: unknown, done: string, after?: () => void) {
    setBusy(true)
    try { await api(`/api/app/forms/${id}/${path}`, { method: 'POST', body }); toast.success(done); after?.(); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  function openPeople() {
    setPicked(new Set()); setDlg('people')
    api<{ users: NonNullable<typeof people> }>(`/api/app/forms/${id}/assignees/`).then((r) => setPeople(r.users)).catch((e) => toast.error(msg(e)))
  }
  async function addPeople() {
    setBusy(true)
    try { for (const u of picked) await api(`/api/app/forms/${id}/assignments/add/`, { method: 'POST', body: { user_id: u } }); toast.success('People added.'); setDlg(null); load() } catch (e) { toast.error(msg(e)); load() } finally { setBusy(false) }
  }
  if (error) return <Alert variant="danger" title={error} />
  if (!d) return <Skeleton className="h-96 w-full" />
  const { form: f } = d
  return (
    <>
      <PageHeader title={f.title} description={f.description || `/${f.slug}`} actions={
        <span className="flex flex-wrap gap-2">
          {d.can_view_responses && <Button variant="outline" onClick={() => nav(`/forms/${f.id}/responses`)}><InboxIcon /> Responses ({f.response_count})</Button>}
          {d.can_edit && <Button variant="outline" onClick={() => nav(`/forms/${f.id}/edit`)}><EditIcon /> Edit</Button>}
          {d.can_delete && <Button variant="destructive" onClick={() => setDlg('delete')}><TrashIcon /> Delete</Button>}
        </span>} />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm"><Badge variant={f.is_active ? 'success' : 'default'} dot>{f.is_active ? 'Open for answers' : 'Closed'}</Badge><span className="text-muted-foreground">{f.schema.length} field(s): {f.schema.map((x) => x.label).join(', ')}</span></div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="grid content-start gap-3 p-4">
          <h2 className="text-sm font-semibold">Send answers from another system</h2>
          <p className="text-xs text-muted-foreground">POST JSON to this address. No login needed while the form is open.</p>
          <div className="flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1.5 text-xs">{d.submit_url}</code><Button size="xs" variant="outline" aria-label="Copy address" onClick={() => copy(d.submit_url)}><CopyIcon /></Button></div>
          <div className="flex items-start gap-2"><pre className="min-w-0 flex-1 overflow-x-auto rounded-md bg-muted px-2 py-1.5 text-xs">{d.sample_body}</pre><Button size="xs" variant="outline" aria-label="Copy sample body" onClick={() => copy(d.sample_body)}><CopyIcon /></Button></div>
        </Card>

        <Card className="grid content-start gap-3 p-4">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-semibold"><UsersIcon className="size-4 text-primary" /> Who is told about new answers</h2>
            {d.can_edit && <Button size="xs" variant="soft" onClick={openPeople}><PlusIcon /> Add people</Button>}</div>
          <p className="text-xs text-muted-foreground">These people can open the form and its answers, and get a notification for each new answer. Superusers are always told.</p>
          {d.assignments.length === 0 && <p className="text-sm text-muted-foreground">Nobody yet.</p>}
          <ul className="grid gap-1.5">{d.assignments.map((a) => (
            <li key={a.user_id} className="flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-1.5 text-sm"><span className="flex-1">{a.name}<span className="ml-2 text-xs text-muted-foreground">{a.username}</span></span>
              {d.can_edit && <button className="grid size-5 place-items-center rounded-full hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove ${a.name}`} disabled={busy} onClick={() => void run(`assignments/${a.user_id}/remove/`, {}, 'Person removed.')}><XIcon className="size-3.5" /></button>}</li>))}
          </ul>
        </Card>

        <Card className="grid content-start gap-3 p-4 xl:col-span-2">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-semibold"><WebhookIcon className="size-4 text-primary" /> Webhooks</h2>
            {d.can_edit && <Button size="xs" variant="soft" onClick={() => { setHook({ url: '', method: 'POST', headers: '' }); setDlg('hook') }}><PlusIcon /> Add webhook</Button>}</div>
          <p className="text-xs text-muted-foreground">Each new answer is sent to these addresses.</p>
          {d.webhooks.length === 0 && <p className="text-sm text-muted-foreground">No webhooks.</p>}
          <ul className="grid gap-1.5">{d.webhooks.map((w) => (
            <li key={w.id} className="flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-1.5 text-sm"><Badge variant="info">{w.method}</Badge><span className="min-w-0 flex-1 truncate">{w.url}</span>
              {d.can_edit && <button className="grid size-5 place-items-center rounded-full hover:bg-destructive/10 hover:text-destructive" aria-label={`Remove webhook ${w.url}`} disabled={busy} onClick={() => void run(`webhooks/${w.id}/remove/`, {}, 'Webhook removed.')}><XIcon className="size-3.5" /></button>}</li>))}
          </ul>
        </Card>

        {d.can_view_responses && (
          <Card className="overflow-hidden xl:col-span-2">
            <div className="flex items-center justify-between border-b p-4"><h2 className="text-sm font-semibold">Latest answers</h2><Link to={`/forms/${f.id}/responses`} className="text-sm text-primary hover:underline">View all</Link></div>
            {d.latest.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No answers yet.</p> : (
              <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>#</TableHead><TableHead>When</TableHead>{d.columns.map((c) => <TableHead key={c.id}>{c.label}</TableHead>)}</TableRow></TableHeader>
                <TableBody>{d.latest.map((r) => (
                  <TableRow key={r.id} className="cursor-pointer" onClick={() => nav(`/forms/${f.id}/responses/${r.id}`)}><TableCell>{r.id}</TableCell><TableCell className="whitespace-nowrap">{fmtDayTime(r.submitted_at)}</TableCell>{r.cells.map((c, i) => <TableCell key={i} className="max-w-56 truncate">{String(c)}</TableCell>)}</TableRow>))}
                </TableBody></Table></div>)}
          </Card>
        )}
      </div>

      <Dialog open={dlg === 'people'} onOpenChange={(o) => { if (!o && !busy) setDlg(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Add people</DialogTitle><DialogDescription>Pick the people who should see this form’s answers.</DialogDescription></DialogHeader>
          {!people ? <Skeleton className="h-40 w-full" /> : <MultiPick items={people.map((p) => ({ id: p.id, label: p.name, sub: p.username }))} selected={picked} onChange={setPicked} placeholder="Search people" />}
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDlg(null)}>Cancel</Button><Button disabled={busy || picked.size === 0} onClick={() => void addPeople()}>{busy ? 'Adding…' : `Add (${picked.size})`}</Button></DialogFooter></DialogContent>
      </Dialog>
      <Dialog open={dlg === 'hook'} onOpenChange={(o) => { if (!o && !busy) setDlg(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Add webhook</DialogTitle><DialogDescription>Called with the answer each time someone submits.</DialogDescription></DialogHeader>
          <div className="grid gap-3">
            <Field label="Address" required htmlFor="wh-url"><Input id="wh-url" value={hook.url} onChange={(e) => setHook({ ...hook, url: e.target.value })} placeholder="https://example.com/hook" /></Field>
            <Field label="Method" htmlFor="wh-method"><Select value={hook.method} onValueChange={(v) => setHook({ ...hook, method: v })}><SelectTrigger id="wh-method"><SelectValue /></SelectTrigger><SelectContent>{['POST', 'PUT', 'PATCH', 'GET'].map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></Field>
            <Field label="Extra headers (optional)" htmlFor="wh-h" hint='A JSON object, e.g. {"Authorization": "Bearer …"}'><Textarea id="wh-h" rows={3} value={hook.headers} onChange={(e) => setHook({ ...hook, headers: e.target.value })} /></Field>
          </div>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDlg(null)}>Cancel</Button><Button disabled={busy} onClick={() => void run('webhooks/add/', hook, 'Webhook added.', () => setDlg(null))}>{busy ? 'Saving…' : 'Add webhook'}</Button></DialogFooter></DialogContent>
      </Dialog>
      <Dialog open={dlg === 'delete'} onOpenChange={(o) => { if (!o && !busy) setDlg(null) }}>
        <DialogContent><DialogHeader><DialogTitle>Delete “{f.title}”?</DialogTitle><DialogDescription>Its {f.response_count} answer(s) are deleted with it. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDlg(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void run('delete/', {}, 'Form deleted.', () => nav('/forms'))}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  )
}
