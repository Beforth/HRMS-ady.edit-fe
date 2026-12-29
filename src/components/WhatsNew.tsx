import { useCallback, useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
  const [picked, setPicked] = useState(0)
  const load = useCallback(async (offset: number) => {
    setBusy(true)
    try {
      const r = await api<{ versions: Ver[]; has_more: boolean }>(`/api/app/whats-new/?offset=${offset}`)
      setVersions((v) => (offset ? [...(v ?? []), ...r.versions] : r.versions)); setMore(r.has_more); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load the release notes.') } finally { setBusy(false) }
  }, [])
  useEffect(() => { if (open && versions === null) void load(0) }, [open, versions, load])
  const v = versions?.[picked]
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="flex h-[88vh] max-w-5xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle className="text-2xl">What's new</DialogTitle>
          <DialogDescription>Pick a version to see what changed.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          {versions && versions.length > 0 && (
            <nav aria-label="Versions" className="flex shrink-0 gap-1 overflow-auto bg-muted/50 p-3 sm:w-48 sm:flex-col">
              {versions.map((x, i) => (
                <button key={x.version} type="button" aria-current={i === picked ? 'true' : undefined} onClick={() => setPicked(i)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring ${i === picked ? 'bg-primary-soft text-primary' : 'hover:bg-secondary'}`}>
                  <span className="flex items-center gap-2 text-sm font-semibold tabular-nums">{x.version}{i === 0 && <Badge variant="success">Latest</Badge>}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">{x.date && fmtDate(x.date)}</span>
                </button>
              ))}
              {more && <Button variant="ghost" size="sm" className="shrink-0" disabled={busy} onClick={() => void load(versions.length)}>{busy ? 'Loading…' : 'Show older'}</Button>}
            </nav>
          )}
          {/* key: a newly picked version starts at the top */}
          <div key={v?.version} className="min-h-0 flex-1 overflow-y-auto px-6 py-5 sm:px-8">
            {versions === null && !error && <Skeleton className="h-48 w-full" />}
            {error && <Alert variant="danger" title={error} />}
            {versions?.length === 0 && <p className="text-sm text-muted-foreground">No release notes yet.</p>}
            {/* The notes arrive as HTML, so befui's Alert (callout), Table and Markdown (code) looks are applied by tag. */}
            {v && <div className="text-[15px] leading-relaxed text-muted-foreground
              [&>p:first-child]:text-xl [&>p:first-child]:font-semibold [&>p:first-child]:leading-snug [&>p:first-child]:tracking-tight [&>p:first-child]:text-foreground
              [&_:is(h3,h4)]:mb-2 [&_:is(h3,h4)]:mt-7 [&_:is(h3,h4)]:flex [&_:is(h3,h4)]:items-center [&_:is(h3,h4)]:gap-2.5 [&_:is(h3,h4)]:text-base [&_:is(h3,h4)]:font-semibold [&_:is(h3,h4)]:text-foreground
              [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-primary [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-2 [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]
              [&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:pl-[1.9rem] [&_li]:mb-1.5 [&_li]:marker:text-border [&_p]:mb-2
              [&_strong]:font-semibold [&_strong]:text-foreground
              [&_blockquote]:my-4 [&_blockquote]:rounded-lg [&_blockquote]:border [&_blockquote]:border-info/20 [&_blockquote]:bg-info/5 [&_blockquote]:p-3.5
              [&_table]:my-4 [&_table]:block [&_table]:overflow-x-auto [&_table]:text-[13px] [&_tr]:border-b [&_tr:last-child]:border-0 [&_td]:px-4 [&_td]:py-3
              [&_th]:h-9 [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:text-left [&_th]:text-[11px] [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-wider
              [&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em]"
              dangerouslySetInnerHTML={{ __html: v.html }} />}
          </div>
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
