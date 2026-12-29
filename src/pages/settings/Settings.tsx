import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input, Textarea } from '@/components/ui/input'
import { FileInput } from '@/components/shared'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { Building2Icon, BuildingIcon, DatabaseIcon, DownloadIcon, EditIcon, MailIcon, PlusIcon, TrashIcon, UserMinusIcon, UsersIcon } from '@/components/ui/icons'
import { useAuth } from '@/auth/AuthProvider'
import { api } from '@/lib/api'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const TEXT = ['company_name', 'company_email', 'company_phone', 'company_website', 'company_address', 'company_description', 'footer_text', 'social_linkedin', 'social_twitter', 'social_facebook'] as const
interface Company { can_edit: boolean; values: Record<string, string>; logo: string; resignation_notice_days: number }

function CompanyTab() {
  const [d, setD] = useState<Company | null>(null)
  const [v, setV] = useState<Record<string, string>>({})
  const [logo, setLogo] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<Company>('/api/app/settings/company/').then((r) => { setD(r); setV(r.values) }).catch((e) => setError(msg(e))) }, [])
  const bind = (k: string) => ({ id: `cs-${k}`, value: v[k] ?? '', disabled: !d?.can_edit, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value }) })
  async function save() {
    setBusy(true); setError('')
    const fd = new FormData()
    ;[...TEXT, 'hr_contact_name', 'primary_color', 'secondary_color'].forEach((k) => fd.append(k, v[k] ?? ''))
    if (logo) fd.append('company_logo', logo)
    try { const r = await api<{ message: string }>('/api/app/settings/company/save/', { method: 'POST', form: fd }); toast.success(r.message); setLogo(null) } catch (e) { setError(msg(e)) } finally { setBusy(false) }
  }
  if (!d) return error ? <Alert variant="danger" title={error} /> : <Skeleton className="h-96 w-full" />
  return (
    <Card className="grid gap-3 p-5 sm:grid-cols-2">
      <Field label="Company name" required htmlFor="cs-company_name"><Input {...bind('company_name')} /></Field>
      <Field label="Company email" htmlFor="cs-company_email"><Input type="email" {...bind('company_email')} /></Field>
      <Field label="Phone" htmlFor="cs-company_phone"><Input {...bind('company_phone')} /></Field>
      <Field label="Website" htmlFor="cs-company_website"><Input type="url" {...bind('company_website')} /></Field>
      <div className="sm:col-span-2"><Field label="Address" htmlFor="cs-company_address"><Textarea rows={2} {...bind('company_address')} /></Field></div>
      <div className="sm:col-span-2"><Field label="About the company" htmlFor="cs-company_description"><Textarea rows={3} {...bind('company_description')} /></Field></div>
      <Field label="Main colour" htmlFor="cs-primary_color"><Input type="color" {...bind('primary_color')} /></Field>
      <Field label="Second colour" htmlFor="cs-secondary_color"><Input type="color" {...bind('secondary_color')} /></Field>
      <div className="sm:col-span-2"><Field label="Footer text" htmlFor="cs-footer_text"><Textarea rows={2} {...bind('footer_text')} /></Field></div>
      <Field label="LinkedIn" htmlFor="cs-social_linkedin"><Input type="url" {...bind('social_linkedin')} /></Field>
      <Field label="Twitter / X" htmlFor="cs-social_twitter"><Input type="url" {...bind('social_twitter')} /></Field>
      <Field label="Facebook" htmlFor="cs-social_facebook"><Input type="url" {...bind('social_facebook')} /></Field>
      <div className="sm:col-span-2"><Field label="Logo" hint={d.logo && !logo ? 'A logo is set. Choose a file to replace it.' : 'An image up to 5 MB.'} htmlFor="cs-logo">
        <div className="flex items-center gap-3">{d.logo && <img src={d.logo} alt="Current logo" className="h-10 rounded border bg-white p-1" />}<FileInput id="cs-logo" className="min-w-0 flex-1" accept="image/*" maxMB={5} disabled={!d.can_edit} file={logo} onFile={setLogo} /></div></Field></div>
      {error && <div className="sm:col-span-2"><Alert variant="danger" title={error} /></div>}
      {d.can_edit && <div className="flex justify-end sm:col-span-2"><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></div>}
    </Card>
  )
}

function HrTab() {
  const [d, setD] = useState<Company | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<Company>('/api/app/settings/company/').then((r) => { setD(r); setName(r.values.hr_contact_name ?? '') }).catch((e) => toast.error(msg(e))) }, [])
  async function save() {
    setBusy(true)
    try { const r = await api<{ message: string }>('/api/app/settings/hr/save/', { method: 'POST', body: { hr_contact_name: name } }); toast.success(r.message) } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  if (!d) return <Skeleton className="h-32 w-full" />
  return (
    <Card className="grid max-w-xl gap-3 p-5">
      <Field label="HR contact name" hint="Shown in emails, for example 'Regards, HR Name'." htmlFor="hr-name"><Input id="hr-name" value={name} disabled={!d.can_edit} onChange={(e) => setName(e.target.value)} /></Field>
      {d.can_edit && <div className="flex justify-end"><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></div>}
    </Card>
  )
}

function ResignationTab() {
  const [d, setD] = useState<Company | null>(null)
  const [days, setDays] = useState('30')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<Company>('/api/app/settings/company/').then((r) => { setD(r); setDays(String(r.resignation_notice_days)) }).catch((e) => toast.error(msg(e))) }, [])
  async function save() {
    setBusy(true)
    try { const r = await api<{ message: string }>('/api/app/settings/resignation/save/', { method: 'POST', body: { resignation_notice_days: days } }); toast.success(r.message) } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  if (!d) return <Skeleton className="h-32 w-full" />
  return (
    <Card className="grid max-w-xl gap-3 p-5">
      <Field label="Notice period (days)" hint="The default when someone resigns." htmlFor="rs-days"><Input id="rs-days" type="number" min={0} value={days} disabled={!d.can_edit} onChange={(e) => setDays(e.target.value)} /></Field>
      {d.can_edit && <div className="flex justify-end"><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></div>}
    </Card>
  )
}

interface CompanyRow { id: number; name: string; is_active: boolean; employees: number }
function CompaniesTab() {
  const [d, setD] = useState<{ rows: CompanyRow[]; can_edit: boolean } | null>(null)
  const [edit, setEdit] = useState<CompanyRow | null | undefined>(undefined)
  const [name, setName] = useState('')
  const [active, setActive] = useState(true)
  const [del, setDel] = useState<CompanyRow | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ rows: CompanyRow[]; can_edit: boolean }>('/api/app/settings/companies/').then(setD).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  const open = (c: CompanyRow | null) => { setEdit(c); setName(c?.name ?? ''); setActive(c?.is_active ?? true); setError('') }
  async function save() {
    setBusy(true); setError('')
    try { await api(edit ? `/api/app/settings/companies/${edit.id}/edit/` : '/api/app/settings/companies/create/', { method: 'POST', body: { name, is_active: active } }); toast.success('Company saved.'); setEdit(undefined); load() } catch (e) { setError(msg(e)) } finally { setBusy(false) }
  }
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/settings/companies/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Company deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)); setDel(null) } finally { setBusy(false) }
  }
  if (!d) return error ? <Alert variant="danger" title={error} /> : <Skeleton className="h-40 w-full" />
  return (
    <>
      {d.can_edit && <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => open(null)}><PlusIcon /> Add company</Button></div>}
      <Card className="overflow-hidden p-0">
        {d.rows.length === 0 ? <div className="p-6"><EmptyState title="No companies yet." /></div> : (
          <Table><TableHeader><TableRow><TableHead>Company</TableHead><TableHead>People</TableHead><TableHead>Status</TableHead>{d.can_edit && <TableHead className="w-24" />}</TableRow></TableHeader>
            <TableBody>{d.rows.map((c) => (
              <TableRow key={c.id}><TableCell className="font-medium">{c.name}</TableCell><TableCell>{c.employees}</TableCell>
                <TableCell><Badge variant={c.is_active ? 'success' : 'default'}>{c.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                {d.can_edit && <TableCell className="whitespace-nowrap text-right"><Button size="xs" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => open(c)}><EditIcon /></Button><Button size="xs" variant="ghost" aria-label={`Delete ${c.name}`} onClick={() => setDel(c)}><TrashIcon /></Button></TableCell>}</TableRow>
            ))}</TableBody></Table>
        )}
      </Card>
      <Dialog open={edit !== undefined} onOpenChange={(o) => { if (!o && !busy) setEdit(undefined) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit ? 'Edit company' : 'Add company'}</DialogTitle><DialogDescription>Companies appear in the employee form.</DialogDescription></DialogHeader>
          <Field label="Name" required htmlFor="co-name"><Input id="co-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={active} onCheckedChange={(x) => setActive(x === true)} /> Active</label>
          {error && <Alert variant="danger" title={error} />}
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setEdit(undefined)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>A company that still has people cannot be deleted.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

interface Smtp { id: number; name: string; email_host: string; email_port: number; email_use_tls: boolean; email_use_ssl: boolean; email_host_user: string; default_from_email: string; is_active: boolean; is_default: boolean }
const BLANK = { name: '', email_host: '', email_port: '587', email_host_user: '', email_host_password: '', default_from_email: '', email_use_tls: true, email_use_ssl: false, is_active: true, is_default: false }
function EmailTab() {
  const [rows, setRows] = useState<Smtp[] | null>(null)
  const [edit, setEdit] = useState<Smtp | null | undefined>(undefined)
  const [f, setF] = useState(BLANK)
  const [del, setDel] = useState<Smtp | null>(null)
  const [test, setTest] = useState<Smtp | null>(null)
  const [to, setTo] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ rows: Smtp[] }>('/api/app/settings/email/').then((r) => setRows(r.rows)).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  const open = (s: Smtp | null) => { setEdit(s); setError(''); setF(s ? { ...s, email_port: String(s.email_port), email_host_password: '' } : BLANK) }
  const bind = (k: 'name' | 'email_host' | 'email_port' | 'email_host_user' | 'default_from_email') => ({ id: `sm-${k}`, value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) })
  const tick = (k: 'email_use_tls' | 'email_use_ssl' | 'is_active' | 'is_default', label: string) => <label className="flex items-center gap-2 text-sm"><Checkbox checked={f[k]} onCheckedChange={(x) => setF({ ...f, [k]: x === true })} /> {label}</label>
  async function run(fn: () => Promise<unknown>, ok: string, then?: () => void) { setBusy(true); try { await fn(); toast.success(ok); then?.(); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) } }
  async function save() {
    setBusy(true); setError('')
    try { await api(edit ? `/api/app/settings/email/${edit.id}/save/` : '/api/app/settings/email/save/', { method: 'POST', body: { ...f, email_port: Number(f.email_port) } }); toast.success('Email settings saved.'); setEdit(undefined); load() } catch (e) { setError(msg(e)) } finally { setBusy(false) }
  }
  if (!rows) return error ? <Alert variant="danger" title={error} /> : <Skeleton className="h-40 w-full" />
  return (
    <>
      <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => open(null)}><PlusIcon /> Add email account</Button></div>
      <Card className="overflow-hidden p-0">
        {rows.length === 0 ? <div className="p-6"><EmptyState title="No email account yet." description="Add the mail account the system sends email from." /></div> : (
          <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Server</TableHead><TableHead>Login</TableHead><TableHead>Sends as</TableHead><TableHead>Status</TableHead><TableHead className="w-44" /></TableRow></TableHeader>
            <TableBody>{rows.map((s) => (
              <TableRow key={s.id}><TableCell className="font-medium">{s.name}</TableCell><TableCell>{s.email_host}:{s.email_port}</TableCell><TableCell>{s.email_host_user}</TableCell><TableCell>{s.default_from_email}</TableCell>
                <TableCell><div className="flex gap-1">{s.is_default && <Badge variant="info">Default</Badge>}<Badge variant={s.is_active ? 'success' : 'default'}>{s.is_active ? 'Active' : 'Off'}</Badge></div></TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  {!s.is_default && <Button size="xs" variant="ghost" disabled={busy} onClick={() => void run(() => api(`/api/app/settings/email/${s.id}/default/`, { method: 'POST', body: {} }), 'Default email account changed.')}>Make default</Button>}
                  <Button size="xs" variant="ghost" aria-label={`Send a test email from ${s.name}`} onClick={() => { setTest(s); setTo('') }}><MailIcon /></Button>
                  <Button size="xs" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => open(s)}><EditIcon /></Button>
                  <Button size="xs" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => setDel(s)}><TrashIcon /></Button></TableCell></TableRow>
            ))}</TableBody></Table></div>
        )}
      </Card>
      <Dialog open={edit !== undefined} onOpenChange={(o) => { if (!o && !busy) setEdit(undefined) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit ? 'Edit email account' : 'Add email account'}</DialogTitle><DialogDescription>For Gmail use an app password, not your normal one.</DialogDescription></DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Name" required htmlFor="sm-name"><Input {...bind('name')} placeholder="Company Gmail" /></Field></div>
            <Field label="SMTP server" required htmlFor="sm-email_host"><Input {...bind('email_host')} placeholder="smtp.gmail.com" /></Field>
            <Field label="Port" htmlFor="sm-email_port"><Input type="number" {...bind('email_port')} /></Field>
            <Field label="Login (email)" required htmlFor="sm-email_host_user"><Input type="email" {...bind('email_host_user')} /></Field>
            <Field label="Password / app password" required={!edit} hint={edit ? 'Leave blank to keep the saved one.' : undefined} htmlFor="sm-pw"><PasswordInput id="sm-pw" autoComplete="new-password" value={f.email_host_password} onChange={(e) => setF({ ...f, email_host_password: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Send emails as" required htmlFor="sm-default_from_email"><Input type="email" {...bind('default_from_email')} /></Field></div>
            <div className="flex flex-wrap gap-4 sm:col-span-2">{tick('email_use_tls', 'Use TLS')}{tick('email_use_ssl', 'Use SSL')}{tick('is_active', 'Active')}{tick('is_default', 'Make default')}</div>
          </div>
          {error && <Alert variant="danger" title={error} />}
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setEdit(undefined)}>Cancel</Button><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!test} onOpenChange={(o) => { if (!o && !busy) setTest(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Send a test email</DialogTitle><DialogDescription>Uses “{test?.name}”. If it arrives, the settings work.</DialogDescription></DialogHeader>
          <Field label="Send to" htmlFor="sm-test"><Input id="sm-test" type="email" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setTest(null)}>Cancel</Button><Button disabled={busy || !to} onClick={() => test && void run(() => api(`/api/app/settings/email/${test.id}/test/`, { method: 'POST', body: { test_email: to } }), 'Test email sent.', () => setTest(null))}>{busy ? 'Sending…' : 'Send'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>The system stops sending email from this account.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => del && void run(() => api(`/api/app/settings/email/${del.id}/delete/`, { method: 'POST', body: {} }), 'Email settings deleted.', () => setDel(null))}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function BackupTab() {
  const [d, setD] = useState<{ available: boolean; size_mb: number; download_url: string } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<{ available: boolean; size_mb: number; download_url: string }>('/api/app/settings/backup/').then(setD).catch((e) => setError(msg(e))) }, [])
  if (error) return <Alert variant="danger" title={error} />
  if (!d) return <Skeleton className="h-32 w-full" />
  if (!d.available) return <Alert variant="warning" title="Backup is not available" >Backup works only when the database is SQLite. This server uses a different database.</Alert>
  return (
    <Card className="grid max-w-xl gap-3 p-5">
      <div><h2 className="text-sm font-semibold">Download backup</h2><p className="mt-1 text-sm text-muted-foreground">Saves a copy of the whole database ({d.size_mb} MB now). Keep it somewhere safe. The download is added to the audit log.</p></div>
      <div><Button asChild><a href={d.download_url}><DownloadIcon /> Download backup</a></Button></div>
    </Card>
  )
}

export default function Settings() {
  const { tab = 'company' } = useParams()
  const nav = useNavigate()
  const { can, user } = useAuth()
  const tabs = [{ value: 'company', label: <><BuildingIcon />Company</> }, { value: 'hr', label: <><UsersIcon />HR</> }, { value: 'companies', label: <><Building2Icon />Companies</> }, { value: 'resignation', label: <><UserMinusIcon />Resignation</> },
    ...(can('settings.manage_email') ? [{ value: 'email', label: <><MailIcon />Email</> }] : []), ...(user?.is_superuser ? [{ value: 'backup', label: <><DatabaseIcon />Backup</> }] : [])]
  const current = tabs.some((t) => t.value === tab) ? tab : 'company'
  return (
    <>
      <PageHeader title="Settings" description="Company details and system options." />
      <div className="mb-4"><Segmented value={current} onValueChange={(v) => nav(`/settings/${v}`)} options={tabs} /></div>
      {current === 'company' && <CompanyTab />}
      {current === 'hr' && <HrTab />}
      {current === 'companies' && <CompaniesTab />}
      {current === 'resignation' && <ResignationTab />}
      {current === 'email' && <EmailTab />}
      {current === 'backup' && <BackupTab />}
    </>
  )
}
