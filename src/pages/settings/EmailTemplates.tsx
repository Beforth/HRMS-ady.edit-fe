import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input, Textarea } from '@/components/ui/input'
import { FilesInput } from '@/components/shared'
import { Field } from '@/components/ui/label'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, MailIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
interface Row { id: number; name: string; category: string; category_label: string; subject: string; description: string; is_active: boolean; is_default: boolean; allow_attachments: boolean; max_attachments: number; max_file_size: number; allowed_file_types: string[] }
interface List { rows: Row[]; page: number; page_count: number; total: number; categories: { value: string; label: string }[] }
const ALL = '__all__'

export default function EmailTemplates() {
  const nav = useNavigate()
  const [d, setD] = useState<List | null>(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState(ALL)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [del, setDel] = useState<Row | null>(null)
  const [prev, setPrev] = useState<{ name: string; subject: string; body: string } | null>(null)
  const [send, setSend] = useState<Row | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [to, setTo] = useState({ email: '', name: '', note: '' })
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    const p = new URLSearchParams({ page: String(page) })
    if (q.trim()) p.set('q', q.trim())
    if (cat !== ALL) p.set('category', cat)
    api<List>(`/api/app/email-templates/?${p}`).then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e)))
  }, [q, cat, page])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  async function preview(r: Row) { try { setPrev(await api(`/api/app/email-templates/${r.id}/preview/`)) } catch (e) { toast.error(msg(e)) } }
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/email-templates/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Template deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  async function sendMail() {
    if (!send) return
    setBusy(true)
    const fd = new FormData()
    fd.append('recipient_email', to.email); fd.append('recipient_name', to.name); fd.append('custom_message', to.note)
    files.forEach((f) => fd.append('attachments', f))
    try { const r = await api<{ message?: string }>(`/api/app/email-templates/${send.id}/send/`, { method: 'POST', form: fd }); toast.success(r.message || 'Email sent.'); setSend(null) } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title="Email Templates" description="Ready-made emails. Use {{ recipient_name }}, {{ company_name }}, {{ hr_name }} and similar in the text." actions={<Button size="sm" onClick={() => nav('/settings/email-templates/new')}><PlusIcon /> New template</Button>} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Input className="max-w-xs" placeholder="Search name or subject" aria-label="Search templates" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />
        <Select value={cat} onValueChange={(v) => { setCat(v); setPage(1) }}>
          <SelectTrigger className="w-48" aria-label="Category"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All categories</SelectItem>{d?.categories.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <Skeleton className="h-56 w-full" />}
      {d && (
        <Card className="overflow-hidden p-0">
          {d.rows.length === 0 ? <div className="p-6"><EmptyState title="No templates found." /></div> : (
            <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Subject</TableHead><TableHead>Status</TableHead><TableHead className="w-44" /></TableRow></TableHeader>
              <TableBody>{d.rows.map((r) => (
                <TableRow key={r.id}><TableCell className="font-medium">{r.name}</TableCell><TableCell>{r.category_label}</TableCell><TableCell className="max-w-xs truncate">{r.subject}</TableCell>
                  <TableCell><div className="flex gap-1">{r.is_default && <Badge variant="info">Default</Badge>}<Badge variant={r.is_active ? 'success' : 'default'}>{r.is_active ? 'Active' : 'Off'}</Badge></div></TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button size="xs" variant="ghost" onClick={() => void preview(r)}>Preview</Button>
                    <Button size="xs" variant="ghost" aria-label={`Send ${r.name}`} onClick={() => { setSend(r); setFiles([]); setTo({ email: '', name: '', note: '' }) }}><MailIcon /></Button>
                    <Button size="xs" variant="ghost" aria-label={`Edit ${r.name}`} onClick={() => nav(`/settings/email-templates/${r.id}/edit`)}><EditIcon /></Button>
                    <Button size="xs" variant="ghost" aria-label={`Delete ${r.name}`} onClick={() => setDel(r)}><TrashIcon /></Button></TableCell></TableRow>
              ))}</TableBody></Table></div>
          )}
          {d.page_count > 1 && <div className="border-t p-3"><Pagination page={d.page} pageCount={d.page_count} onPageChange={setPage} /></div>}
        </Card>
      )}

      <Dialog open={!!prev} onOpenChange={(o) => { if (!o) setPrev(null) }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>{prev?.name}</DialogTitle><DialogDescription>Shown with sample data.</DialogDescription></DialogHeader>
          <div className="text-sm font-medium">Subject: {prev?.subject}</div>
          {/* the email is the company's own HTML, shown in a sandboxed frame so it cannot run scripts here */}
          <iframe title="Email preview" sandbox="" srcDoc={prev?.body} className="h-80 w-full rounded-md border bg-white" />
        </DialogContent>
      </Dialog>

      <Dialog open={!!send} onOpenChange={(o) => { if (!o && !busy) setSend(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Send “{send?.name}”</DialogTitle><DialogDescription>Goes out through the default email account.</DialogDescription></DialogHeader>
          <Field label="Send to (email)" required htmlFor="sd-email"><Input id="sd-email" type="email" value={to.email} onChange={(e) => setTo({ ...to, email: e.target.value })} /></Field>
          <Field label="Their name" htmlFor="sd-name"><Input id="sd-name" value={to.name} onChange={(e) => setTo({ ...to, name: e.target.value })} /></Field>
          <Field label="Extra message" htmlFor="sd-note"><Textarea id="sd-note" rows={3} value={to.note} onChange={(e) => setTo({ ...to, note: e.target.value })} /></Field>
          {send?.allow_attachments && (
            <Field label="Attachments" htmlFor="sd-files" hint={`Up to ${send.max_attachments} files, ${send.max_file_size} MB each${send.allowed_file_types.length ? `. Allowed: ${send.allowed_file_types.join(', ')}` : ''}.`}>
              <FilesInput id="sd-files" accept={send.allowed_file_types.map((t) => `.${t}`).join(',')} maxMB={send.max_file_size} maxFiles={send.max_attachments} files={files} onFiles={setFiles} />
            </Field>)}
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setSend(null)}>Cancel</Button><Button disabled={busy || !to.email} onClick={() => void sendMail()}>{busy ? 'Sending…' : 'Send'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
