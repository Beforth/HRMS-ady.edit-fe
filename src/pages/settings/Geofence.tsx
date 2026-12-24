import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Row { id: number; name: string; latitude: string; longitude: string; radius: number; is_active: boolean }
interface List { rows: Row[]; settings: { geofence_enabled: boolean; live_photo_required: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Geofence() {
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const nav = useNavigate()
  const [del, setDel] = useState<Row | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<List>('/api/app/geofence/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  async function flip(key: 'geofence_enabled' | 'live_photo_required', on: boolean) {
    setBusy(true)
    try { await api('/api/app/geofence/switches/', { method: 'POST', body: { [key]: on } }); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/geofence/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Location deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Geofencing" description="Where people may mark attendance from." actions={<Button onClick={() => nav(`/settings/geofence/new`)}><PlusIcon /> Add location</Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {d && <Card className="mb-4 grid gap-3 p-4">
        <label className="flex items-start gap-3 text-sm"><Checkbox disabled={busy} checked={d.settings.geofence_enabled} onCheckedChange={(v) => void flip('geofence_enabled', v === true)} /><span><b>Require people to be at a location</b><br /><span className="text-muted-foreground">When on, attendance can be marked only inside an active location's range.</span></span></label>
        <label className="flex items-start gap-3 text-sm"><Checkbox disabled={busy} checked={d.settings.live_photo_required} onCheckedChange={(v) => void flip('live_photo_required', v === true)} /><span><b>Ask for a live photo</b><br /><span className="text-muted-foreground">A photo is taken when someone checks in or out.</span></span></label>
      </Card>}
      <Card className="overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : d.rows.length === 0 ? <div className="p-6"><EmptyState title="No locations yet." description="Add the plants or offices people may check in from." /></div> : (
            <div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Location</TableHead><TableHead>Latitude</TableHead><TableHead>Longitude</TableHead><TableHead>Range</TableHead><TableHead>Status</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
              <TableBody>{d.rows.map((g) => (
                <TableRow key={g.id}><TableCell className="font-medium">{g.name}</TableCell><TableCell>{g.latitude}</TableCell><TableCell>{g.longitude}</TableCell><TableCell>{g.radius} m</TableCell>
                  <TableCell><Badge variant={g.is_active ? 'success' : 'default'}>{g.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                  <TableCell className="whitespace-nowrap text-right"><Button size="xs" variant="ghost" aria-label={`Edit ${g.name}`} onClick={() => nav(`/settings/geofence/${g.id}/edit`)}><EditIcon /></Button><Button size="xs" variant="ghost" aria-label={`Delete ${g.name}`} onClick={() => setDel(g)}><TrashIcon /></Button></TableCell></TableRow>
              ))}</TableBody>
            </Table></div>
          )}
      </Card>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>People can no longer check in from here. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
