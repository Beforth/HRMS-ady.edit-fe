import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { RichTextEditor } from '@/components/shared'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/page-form'
import { useNavigate, useParams } from 'react-router-dom'

interface Policy { id: number; title: string; subtitle: string; sort_order: number; is_active: boolean; updated_at: string; updated_by: string; preview?: string; source_text?: string; has_rich_text?: boolean; editor_html?: string }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function PolicyDialog({ id, onClose }: { id: number | null; onClose: (changed: boolean) => void }) {
  const [f, setF] = useState({ title: '', subtitle: '', source_text: '', body_html: '', sort_order: '', is_active: true })
  const [start, setStart] = useState('')       // what the editor opens with
  const [ready, setReady] = useState(id === null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (id === null) return
    api<{ policy: Policy }>(`/api/app/onboarding/policies/${id}/`).then(({ policy: p }) => {
      setF({ title: p.title, subtitle: p.subtitle, source_text: p.source_text ?? '', body_html: p.editor_html ?? '', sort_order: String(p.sort_order), is_active: p.is_active }); setStart(p.editor_html ?? ''); setReady(true)
    }).catch((e) => setError(msg(e)))
  }, [id])
  async function save() {
    if (!f.title.trim()) return setError('Title is required.')
    if (!f.source_text.trim()) return setError('Policy content is required.')
    setBusy(true); setError('')
    try {
      await api(id === null ? '/api/app/onboarding/policies/create/' : `/api/app/onboarding/policies/${id}/edit/`, { method: 'POST', body: { ...f, sort_order: f.sort_order.trim() === '' ? '' : Number(f.sort_order) || 0 } })
      toast.success('Policy saved.'); onClose(true)
    } catch (e) { setError(msg(e)); setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(false) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{id === null ? 'New policy' : 'Edit policy'}</DialogTitle><DialogDescription>Shown to new joiners on the onboarding form.</DialogDescription></DialogHeader>
        {!ready ? <Skeleton className="h-48 w-full" /> : (
          <div className="grid gap-3">
            <Field label="Title" required htmlFor="po-t"><Input id="po-t" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Subtitle" htmlFor="po-s"><Input id="po-s" value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} /></Field>
            <Field label="Policy content" required htmlFor="po-c" hint="Use headings for sections, lists for points and indent for sub-points. Formatting is cleaned before it shows on the onboarding form.">
              <RichTextEditor id="po-c" html={start} onChange={(body_html, source_text) => setF((x) => ({ ...x, body_html, source_text }))} /></Field>
            <div className="grid grid-cols-2 items-end gap-3">
              <Field label="Order" htmlFor="po-o"><Input id="po-o" type="number" min={0} placeholder="Next number" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: e.target.value })} /></Field>
              <label className="flex items-center gap-2 pb-2 text-sm"><Checkbox checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v === true })} /> Active</label>
            </div>
          </div>
        )}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy || !ready} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function PolicyFormPage() {
  const { id } = useParams()
  const nav = useNavigate()
  return <PolicyDialog id={id ? Number(id) : null} onClose={() => nav('/onboarding/policies')} />
}
