import { SidebarPref } from '@/components/SidebarPref'
import { Tooltip } from '@/components/ui/tooltip'
import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { CameraIcon, KeyIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { tidyName } from '@/lib/format'
import { useAuth } from '@/auth/AuthProvider'

interface Profile {
  username: string; first_name: string; last_name: string; full_name: string; email: string; phone_number: string; location: string; bio: string
  picture: string | null; is_superuser: boolean
  employee: { emp_id: string; department: string; designation: string; company: string } | null
  prefs: Record<PrefKey, boolean>
}
type PrefKey = 'email_notifications' | 'push_notifications' | 'time_format_24h' | 'show_online_status'
const PREFS: { key: PrefKey; label: string; hint: string }[] = [
  { key: 'email_notifications', label: 'Email notifications', hint: 'Get an email when something needs your attention.' },
  { key: 'push_notifications', label: 'Push notifications', hint: 'Get alerts on your phone or browser.' },
  { key: 'time_format_24h', label: '24-hour time', hint: 'Show 17:30 instead of 5:30 PM.' },
  { key: 'show_online_status', label: 'Show when I am online', hint: 'Other people can see that you are active.' },
]
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function ProfilePage() {
  const { refresh } = useAuth()
  const [p, setP] = useState<Profile | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<{ profile: Profile }>('/api/app/profile/').then((r) => setP(r.profile)).catch((e) => setError(msg(e))) }, [])
  if (error) return <Alert variant="danger" title={error} />
  if (!p) return <><Skeleton className="h-96 w-full" /></>
  const apply = (n: Profile) => { setP(n); void refresh() }
  return (
    <>
      <PageHeader title="My profile" description="Your details, password and preferences." />
      <div className="grid gap-4">
        <Details p={p} onSaved={apply} />
        <PasswordCard />
        <PrefsCard p={p} onSaved={apply} />
        <SidebarPref />
      </div>
    </>
  )
}

function Details({ p, onSaved }: { p: Profile; onSaved: (p: Profile) => void }) {
  const [f, setF] = useState({ first_name: p.first_name, last_name: p.last_name, email: p.email, phone_number: p.phone_number, location: p.location, bio: p.bio })
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pick = useRef<HTMLInputElement>(null)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  async function save() {
    setBusy(true); setError('')
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => fd.append(k, v))
    if (file) fd.append('profile_picture', file)
    try {
      const r = await api<{ profile: Profile }>('/api/app/profile/save/', { method: 'POST', form: fd })
      toast.success('Profile updated.'); setFile(null); setPreview(null); onSaved(r.profile)
    } catch (e) { setError(msg(e)) } finally { setBusy(false) }
  }
  return (
    <Card className="grid gap-4 p-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative">
          <Avatar name={p.full_name} src={preview ?? p.picture ?? undefined} size="xl" />
          <Tooltip content="Change picture">
          <button type="button" aria-label="Change picture" onClick={() => pick.current?.click()}
            className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full border bg-background shadow-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40"><CameraIcon className="size-4" /></button>
          </Tooltip>
          <input ref={pick} type="file" accept="image/*" className="sr-only" aria-label="Profile picture file"
            onChange={(e) => { const x = e.target.files?.[0] ?? null; setFile(x); setPreview(x ? URL.createObjectURL(x) : null) }} />
        </div>
        <div className="grid gap-1">
          <p className="text-lg font-semibold">{p.full_name}</p>
          <p className="text-sm text-muted-foreground">@{p.username}</p>
          <div className="flex flex-wrap gap-1.5">
            {p.is_superuser && <Badge variant="primary">Super admin</Badge>}
            {p.employee?.emp_id && <Badge>{p.employee.emp_id}</Badge>}
            {p.employee?.designation && <Badge>{p.employee.designation}</Badge>}
            {p.employee?.department && <Badge>{p.employee.department}</Badge>}
          </div>
        </div>
      </div>
      {file && <p className="text-xs text-muted-foreground">New picture chosen: {file.name}. Press Save to use it.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="First name" required htmlFor="pf-first"><Input id="pf-first" value={f.first_name} onChange={set('first_name')} onBlur={(e) => setF({ ...f, first_name: tidyName(e.target.value) })} /></Field>
        <Field label="Last name" required htmlFor="pf-last"><Input id="pf-last" value={f.last_name} onChange={set('last_name')} onBlur={(e) => setF({ ...f, last_name: tidyName(e.target.value) })} /></Field>
        <Field label="Email" required htmlFor="pf-email"><Input id="pf-email" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Phone" htmlFor="pf-phone"><Input id="pf-phone" type="tel" maxLength={20} value={f.phone_number} onChange={set('phone_number')} /></Field>
        <Field label="Location" htmlFor="pf-loc"><Input id="pf-loc" maxLength={100} value={f.location} onChange={set('location')} /></Field>
        <div className="sm:col-span-2"><Field label="About me" htmlFor="pf-bio"><Textarea id="pf-bio" rows={3} value={f.bio} onChange={set('bio')} /></Field></div>
      </div>
      {error && <Alert variant="danger" title={error} />}
      <div className="flex justify-end"><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save changes'}</Button></div>
    </Card>
  )
}

function PasswordCard() {
  const [f, setF] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save() {
    setBusy(true); setError('')
    try {
      await api('/api/app/profile/password/', { method: 'POST', body: f })
      toast.success('Password changed. Please sign in again.')
      setTimeout(() => { window.location.href = '/login' }, 1200)     // the server ended this session
    } catch (e) { setError(msg(e)); setBusy(false) }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  return (
    <Card className="grid gap-4 p-5">
      <div className="flex items-center gap-2"><KeyIcon className="size-4" /><h2 className="font-semibold">Change password</h2></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Current password" htmlFor="pw-cur"><PasswordInput id="pw-cur" autoComplete="current-password" value={f.current_password} onChange={set('current_password')} /></Field>
        <Field label="New password" hint="At least 8 characters." htmlFor="pw-new"><PasswordInput id="pw-new" meter autoComplete="new-password" value={f.new_password} onChange={set('new_password')} /></Field>
        <Field label="Confirm new password" htmlFor="pw-conf"><PasswordInput id="pw-conf" autoComplete="new-password" value={f.confirm_password} onChange={set('confirm_password')} /></Field>
      </div>
      {error && <Alert variant="danger" title={error} />}
      <div className="flex items-center justify-between gap-3"><p className="text-xs text-muted-foreground">You will be signed out and asked to sign in with the new password.</p>
        <Button disabled={busy || !f.current_password || !f.new_password} onClick={() => void save()}>{busy ? 'Changing…' : 'Change password'}</Button></div>
    </Card>
  )
}

function PrefsCard({ p, onSaved }: { p: Profile; onSaved: (p: Profile) => void }) {
  const [v, setV] = useState(p.prefs)
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true)
    try { const r = await api<{ profile: Profile }>('/api/app/profile/preferences/', { method: 'POST', body: v }); toast.success('Preferences saved.'); onSaved(r.profile) }
    catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <Card className="grid gap-4 p-5">
      <h2 className="font-semibold">Preferences</h2>
      <div className="grid gap-2">
        {PREFS.map((x) => (
          <label key={x.key} htmlFor={`pref-${x.key}`} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/40">
            <Checkbox id={`pref-${x.key}`} className="mt-0.5" checked={v[x.key]} onCheckedChange={(c) => setV({ ...v, [x.key]: c === true })} />
            <span className="grid"><span className="text-sm font-medium">{x.label}</span><span className="text-xs text-muted-foreground">{x.hint}</span></span>
          </label>))}
      </div>
      <div className="flex justify-end"><Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save preferences'}</Button></div>
    </Card>
  )
}
