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

interface Row { id: number; name: string; ssid: string; bssid: string; is_active: boolean }
interface List { rows: Row[]; settings: { wifi_restriction_enabled: boolean } }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function WifiNetworks() {
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const nav = useNavigate()
  const [del, setDel] = useState<Row | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<List>('/api/app/wifi-networks/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  async function flip(on: boolean) {
    setBusy(true)
    try { await api('/api/app/wifi-networks/switch/', { method: 'POST', body: { wifi_restriction_enabled: on } }); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  async function remove() {
    if (!del) return
    setBusy(true)
    try { await api(`/api/app/wifi-networks/${del.id}/delete/`, { method: 'POST', body: {} }); toast.success('Network deleted.'); setDel(null); load() } catch (e) { toast.error(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="WiFi Access" description="Office networks allowed to reach the servers." actions={<Button onClick={() => nav(`/settings/wifi/new`)}><PlusIcon /> Add network</Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {d && <Card className="mb-4 p-4">
        <label className="flex items-start gap-3 text-sm"><Checkbox disabled={busy} checked={d.settings.wifi_restriction_enabled} onCheckedChange={(v) => void flip(v === true)} /><span><b>Only allow these networks</b><br /><span className="text-muted-foreground">When on, a connection from any other WiFi network is refused.</span></span></label>
      </Card>}
      <Card className="overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : d.rows.length === 0 ? <div className="p-6"><EmptyState title="No networks yet." /></div> : (
            <div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>SSID</TableHead><TableHead>BSSID</TableHead><TableHead>Status</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
              <TableBody>{d.rows.map((w) => (
                <TableRow key={w.id}><TableCell className="font-medium">{w.name}</TableCell><TableCell>{w.ssid}</TableCell><TableCell><code>{w.bssid || '—'}</code></TableCell>
                  <TableCell><Badge variant={w.is_active ? 'success' : 'default'}>{w.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                  <TableCell className="whitespace-nowrap text-right"><Button size="xs" variant="ghost" aria-label={`Edit ${w.name}`} onClick={() => nav(`/settings/wifi/${w.id}/edit`)}><EditIcon /></Button><Button size="xs" variant="ghost" aria-label={`Delete ${w.name}`} onClick={() => setDel(w)}><TrashIcon /></Button></TableCell></TableRow>
              ))}</TableBody>
            </Table></div>
          )}
      </Card>
      <Dialog open={!!del} onOpenChange={(o) => { if (!o && !busy) setDel(null) }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete “{del?.name}”?</DialogTitle><DialogDescription>This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDel(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
