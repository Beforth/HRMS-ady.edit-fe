import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface Ver { version: string; date: string; html: string }

/** Release notes, newest first, six at a time. The sidebar footer opens it; it also opens by itself once per version per browser. */
export function WhatsNew({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [versions, setVersions] = useState<Ver[] | null>(null)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async (offset: number) => {
    setBusy(true)
    try {
      const r = await api<{ versions: Ver[]; has_more: boolean }>(`/api/app/whats-new/?offset=${offset}`)
      setVersions((v) => (offset ? [...(v ?? []), ...r.versions] : r.versions)); setMore(r.has_more); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load the release notes.') } finally { setBusy(false) }
  }, [])
  useEffect(() => { if (open && versions === null) void load(0) }, [open, versions, load])
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-4xl gap-5 p-8">
        <DialogHeader><DialogTitle className="text-2xl">What's new</DialogTitle><DialogDescription className="text-base">Newest first.</DialogDescription></DialogHeader>
        <div className="max-h-[68vh] overflow-y-auto pr-3">
          {versions === null && !error && <Skeleton className="h-48 w-full" />}
          {error && <p className="text-base text-destructive">{error}</p>}
          {versions?.length === 0 && <p className="text-base text-muted-foreground">No release notes yet.</p>}
          {versions?.map((v) => (
            <section key={v.version} className="border-t pt-6 first:border-0 first:pt-0 [&:not(:first-child)]:mt-7">
              <div className="mb-3 flex items-baseline justify-between"><strong className="text-2xl">{v.version}</strong><span className="text-base text-muted-foreground">{v.date && fmtDate(v.date)}</span></div>
              <div className="text-base leading-relaxed text-foreground/85
                [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:flex [&_h3]:items-center [&_h3]:gap-2 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:uppercase [&_h3]:tracking-wider [&_h3]:text-primary
                [&_h4]:mb-2 [&_h4]:mt-5 [&_h4]:flex [&_h4]:items-center [&_h4]:gap-2 [&_h4]:text-sm [&_h4]:font-bold [&_h4]:uppercase [&_h4]:tracking-wider [&_h4]:text-primary
                [&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-2 [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]
                [&_li]:mb-2.5 [&_p]:mb-2.5 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
                dangerouslySetInnerHTML={{ __html: v.html }} />
            </section>))}
          {more && <div className="mt-5 text-center"><Button variant="outline" disabled={busy} onClick={() => void load(versions?.length ?? 0)}>{busy ? 'Loading…' : 'Show older versions'}</Button></div>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** True the first time this browser sees this version (and remembers it). */
export function firstVisitOfVersion(version: string): boolean {
  if (!version) return false
  const key = `hrms_whats_new_seen_${version}`
  if (localStorage.getItem(key)) return false
  Object.keys(localStorage).filter((k) => k.startsWith('hrms_whats_new_seen_') && k !== key).forEach((k) => localStorage.removeItem(k))
  localStorage.setItem(key, '1')
  return true
}
