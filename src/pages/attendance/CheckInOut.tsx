import { useCallback, useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { FileInput } from '@/components/shared'
import { Field } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { CameraIcon, CheckCircleIcon, LogInIcon, LogOutIcon, MapPinIcon, SearchIcon, TimerIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface DayRow { id: number; check_in: string; check_out: string; check_in_place: string; check_out_place: string; hours_text: string }
interface State {
  today: string; geofence_enabled: boolean; live_photo_required: boolean; photo_required: boolean; can_check_in: boolean; can_mark_others: boolean
  me: { id: number; name: string } | null; my_record: DayRow | null
  employees: { id: number; name: string; record: DayRow | null }[]
}
type Action = 'check_in' | 'check_out'
const time12 = (iso: string) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '')

/** Takes a selfie with the camera; falls back to choosing a picture when there is no camera or it is blocked. */
function PhotoDialog({ title, onDone, onClose }: { title: string; onDone: (f: File) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let dead = false
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((s) => { if (dead) { s.getTracks().forEach((t) => t.stop()); return } stream.current = s; if (video.current) { video.current.srcObject = s; setReady(true) } })
      .catch(() => setError('The camera could not be opened. Allow camera access, or choose a photo instead.'))
    if (!navigator.mediaDevices) setError('This browser cannot open the camera. Choose a photo instead.')
    return () => { dead = true; stream.current?.getTracks().forEach((t) => t.stop()) }
  }, [])
  function snap() {
    const v = video.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight
    c.getContext('2d')?.drawImage(v, 0, 0)
    c.toBlob((b) => { if (b) onDone(new File([b], 'selfie.jpg', { type: 'image/jpeg' })) }, 'image/jpeg', 0.85)
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>A photo is required. Face the camera and take it.</DialogDescription></DialogHeader>
        {error ? <Alert variant="warning" title={error} /> : <video ref={video} autoPlay playsInline muted className="aspect-video w-full rounded-lg bg-black object-cover" />}
        <Field label="Or choose a photo" htmlFor="photo-file"><FileInput id="photo-file" accept="image/*" maxMB={5} file={null} onFile={(f) => { if (f) onDone(f) }} /></Field>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button>{!error && <Button disabled={!ready} onClick={snap}><CameraIcon /> Take photo</Button>}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function position(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('This browser cannot find your location.')); return }
    navigator.geolocation.getCurrentPosition(resolve, (e) => reject(new Error(e.code === 1 ? 'Location access is required to check in or out. Allow it in the browser and try again.' : 'Your location could not be found. Try again.')), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 })
  })
}

const useNow = () => {
  const [n, setN] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setN(new Date()), 1000); return () => clearInterval(t) }, [])
  return n
}
/** 7384 s -> 02:03:04 */
const dur = (ms: number) => { const t = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((x) => String(x).padStart(2, '0')).join(':') }
const TILE: Record<'success' | 'info' | 'warning', string> = { success: 'bg-success/10 text-success', info: 'bg-info/10 text-info', warning: 'bg-warning/15 text-warning' }
function Step({ tone, icon, label, value, sub, live }: { tone: keyof typeof TILE; icon: React.ReactNode; label: string; value: string; sub?: string; live?: boolean }) {
  return (
    <div className="flex items-center gap-3 p-4 sm:p-5">
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-5', TILE[tone])}>{icon}</span>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}{live && <span className="ml-1.5 inline-block size-1.5 animate-pulse rounded-full bg-success align-middle" />}</div>
        <div className="text-xl font-semibold tabular-nums">{value}</div>
        {sub && <div className="truncate text-xs text-muted-foreground">{sub}</div>}
      </div>
    </div>
  )
}

export default function CheckInOut() {
  const [s, setS] = useState<State | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [photoFor, setPhotoFor] = useState<{ emp: number; name: string; action: Action; coords?: GeolocationCoordinates } | null>(null)
  const [date, setDate] = useState('')
  const [tIn, setTIn] = useState('')
  const [tOut, setTOut] = useState('')
  const [q, setQ] = useState('')
  const now = useNow()
  const clock = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  const load = useCallback(() => { api<State>('/api/app/attendance/check-in-out/').then((r) => { setS(r); setError('') }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])
  useEffect(load, [load])

  async function send(emp: number, action: Action, photo: File | null, coords?: GeolocationCoordinates) {
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('action', action); fd.append('employee', String(emp))
      if (coords) { fd.append('latitude', String(coords.latitude)); fd.append('longitude', String(coords.longitude)) }
      if (photo) fd.append(action === 'check_in' ? 'check_in_photo' : 'check_out_photo', photo)
      if (s?.can_mark_others && emp !== s.me?.id) {
        if (date) fd.append('date', date)
        if (action === 'check_in' && tIn) fd.append('check_in_time', tIn)
        if (action === 'check_out' && tOut) fd.append('check_out_time', tOut)
      }
      const r = await api<{ message: string }>('/api/app/attendance/check-in-out/', { method: 'POST', form: fd })
      toast.success(r.message); load()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Something went wrong.') } finally { setBusy(false) }
  }

  /** Location first (only for your own check-in when geofencing is on), then the photo, then send. */
  async function go(emp: number, name: string, action: Action) {
    if (!s) return
    const mine = emp === s.me?.id
    let coords: GeolocationCoordinates | undefined
    if (s.geofence_enabled && mine) {
      setBusy(true)
      try {
        coords = (await position()).coords
        const g = await api<{ valid: boolean; error: string | null; matched_location: string | null }>('/api/app/attendance/geofence/', { method: 'POST', body: { latitude: coords.latitude, longitude: coords.longitude } })
        if (!g.valid) { toast.error(g.error ?? 'You are not within range of a plant.'); setBusy(false); return }
      } catch (e) { toast.error(e instanceof Error ? e.message : 'Location problem.'); setBusy(false); return }
      setBusy(false)
    }
    if (s.photo_required) { setPhotoFor({ emp, name, action, coords }); return }
    await send(emp, action, null, coords)
  }

  const mine = s?.my_record
  const myState = !mine?.check_in ? 'in' : !mine.check_out ? 'out' : 'done'
  const list = (s?.employees ?? []).filter((e) => !q.trim() || e.name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <>
      <PageHeader title="Check In / Out" description={s ? fmtDate(s.today) : undefined} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!s && !error && <Skeleton className="h-40 w-full" />}
      {s && (
        <div className="grid gap-4">
          {s.me && (
            <Card className="overflow-hidden p-0">
              <div className="grid gap-6 bg-gradient-to-br from-primary/10 via-card to-info/10 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">Hello, {s.me.name.split(' ')[0]}</span>
                    {myState === 'in' && <Badge variant="default">Not checked in yet</Badge>}
                    {myState === 'out' && <Badge variant="success">Working now</Badge>}
                    {myState === 'done' && <Badge variant="info">Day complete</Badge>}
                  </div>
                  <div className="mt-1 text-5xl font-bold tabular-nums tracking-tight sm:text-6xl">{clock}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
                  {(s.geofence_enabled || s.photo_required) && (
                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
                      {s.geofence_enabled && <span className="inline-flex items-center gap-1.5 rounded-full border bg-card/70 px-2.5 py-1"><MapPinIcon className="size-3.5 text-primary" />Location is checked</span>}
                      {s.photo_required && <span className="inline-flex items-center gap-1.5 rounded-full border bg-card/70 px-2.5 py-1"><CameraIcon className="size-3.5 text-primary" />Photo required</span>}
                    </div>
                  )}
                </div>
                <div className="grid justify-items-stretch gap-2 md:justify-items-center">
                  {s.can_check_in ? (
                    myState === 'done' ? <div className="flex items-center gap-2 rounded-2xl bg-success/10 px-6 py-4 text-success"><CheckCircleIcon className="size-6" /><span className="font-semibold">You are done for today</span></div>
                      : <Button size="lg" disabled={busy} onClick={() => void go(s.me!.id, s.me!.name, myState === 'in' ? 'check_in' : 'check_out')}
                          className={cn('h-16 min-w-56 rounded-2xl text-lg shadow-lg', myState === 'in' ? 'bg-success text-white shadow-success/30 hover:bg-success/90' : 'bg-destructive text-white shadow-destructive/30 hover:bg-destructive/90')}>
                          {myState === 'in' ? <LogInIcon className="size-5" /> : <LogOutIcon className="size-5" />}{busy ? 'Please wait…' : myState === 'in' ? 'Check in' : 'Check out'}
                        </Button>
                  ) : <Alert variant="warning" title="You can't check yourself in or out from here." />}
                  {myState === 'out' && <span className="text-xs text-muted-foreground">Since {mine?.check_in ? time12(mine.check_in) : ''}</span>}
                </div>
              </div>
              <div className="grid divide-y border-t sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <Step tone="success" icon={<LogInIcon />} label="Checked in" value={mine?.check_in ? time12(mine.check_in) : '—'} sub={mine?.check_in_place} />
                <Step tone="info" icon={<TimerIcon />} label="Working time" value={myState === 'out' && mine?.check_in ? dur(now.getTime() - new Date(mine.check_in).getTime()) : mine?.hours_text || '—'} sub={myState === 'out' ? 'Counting now' : undefined} live={myState === 'out'} />
                <Step tone="warning" icon={<LogOutIcon />} label="Checked out" value={mine?.check_out ? time12(mine.check_out) : '—'} sub={mine?.check_out_place} />
              </div>
            </Card>
          )}
          {!s.me && <Alert variant="warning" title="Your login is not linked to an employee, so you can't check yourself in. You can still mark others." />}

          {s.can_mark_others && (
            <Card className="overflow-hidden p-0">
              <div className="grid gap-3 border-b p-4">
                <div><h2 className="text-sm font-semibold">Mark for an employee</h2><p className="text-xs text-muted-foreground">Leave date and times empty to use now. A date or time you enter is recorded as a manual entry.</p></div>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="grid min-w-56 flex-1 gap-1.5"><label htmlFor="ci-q" className="text-[13px] font-medium">Search</label><Input id="ci-q" leftIcon={<SearchIcon />} placeholder="Employee name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
                  <Field label="Date" htmlFor="ci-date"><Input id="ci-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
                  <Field label="Check-in time" htmlFor="ci-in"><Input id="ci-in" type="time" value={tIn} onChange={(e) => setTIn(e.target.value)} /></Field>
                  <Field label="Check-out time" htmlFor="ci-out"><Input id="ci-out" type="time" value={tOut} onChange={(e) => setTOut(e.target.value)} /></Field>
                </div>
              </div>
              <div className="max-h-[32rem] overflow-auto">
                <Table>
                  <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>In (today)</TableHead><TableHead>Out (today)</TableHead><TableHead className="w-48" /></TableRow></TableHeader>
                  <TableBody>
                    {list.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell className="font-medium">{e.name}</TableCell>
                        <TableCell>{e.record?.check_in ? time12(e.record.check_in) : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell>{e.record?.check_out ? time12(e.record.check_out) : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <Button size="xs" variant="outline" disabled={busy} onClick={() => void go(e.id, e.name, 'check_in')}>Check in</Button>{' '}
                          <Button size="xs" variant="outline" disabled={busy} onClick={() => void go(e.id, e.name, 'check_out')}>Check out</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}
        </div>
      )}
      {photoFor && <PhotoDialog title={`${photoFor.action === 'check_in' ? 'Check-in' : 'Check-out'} photo · ${photoFor.name}`} onClose={() => setPhotoFor(null)}
        onDone={(f) => { const p = photoFor; setPhotoFor(null); void send(p.emp, p.action, f, p.coords) }} />}
    </>
  )
}
