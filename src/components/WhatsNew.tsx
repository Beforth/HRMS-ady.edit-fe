import { useCallback, useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CheckIcon, XIcon } from '@/components/ui/icons'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface Ver { version: string; date: string; html: string }

/** Release notes, newest first, six at a time. Opened from the version number in the sidebar or from WhatsNewCard; it never opens by itself. */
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

const seenKey = (version: string) => `hrms_whats_new_seen_${version}` // the classic pages use the same key
const cardKey = (version: string) => `hrms_whats_new_card_${version}`

/** True until this browser has opened the notes of this version. */
export const notesUnread = (version: string) => !!version && !localStorage.getItem(seenKey(version))

export function markNotesRead(version: string) {
  if (!version) return
  Object.keys(localStorage).filter((k) => /^hrms_whats_new_(seen|card)_/.test(k) && !k.endsWith(`_${version}`)).forEach((k) => localStorage.removeItem(k))
  localStorage.setItem(seenKey(version), '1')
}

/** v2.6.0 is a big release and gets the card; v2.6.1 is a small one and only gets the dot on the version number. */
const isBigRelease = (version: string) => /^v?\d+\.\d+(\.0)?$/.test(version)

/** Small card in the corner, once per big release per browser. It never blocks the page; "See all changes" opens the full notes. */
export function WhatsNewCard({ version, onOpen }: { version: string; onOpen: () => void }) {
  const [card, setCard] = useState<{ title: string; points: string[] } | null>(null)
  useEffect(() => {
    if (!isBigRelease(version) || localStorage.getItem(cardKey(version))) return
    api<{ versions: Ver[] }>('/api/app/whats-new/?offset=0').then((r) => {
      const v = r.versions.find((x) => x.version === version)
      if (!v) return // notes not loaded on the server yet (seed_versions): try again on the next visit
      const doc = new DOMParser().parseFromString(v.html, 'text/html')
      const points = [...doc.querySelectorAll('li > strong:first-child')].slice(0, 3).map((e) => (e.textContent ?? '').trim().replace(/[.:]$/, ''))
      localStorage.setItem(cardKey(version), '1')
      setCard({ title: doc.querySelector('.wn-focus')?.textContent?.trim() || 'Improvements and fixes', points })
    }).catch(() => { /* only a hint: the notes stay one click away in the sidebar */ })
  }, [version])
  if (!card) return null
  return (
    <Card role="region" aria-label="What's new" className="print-hide fixed bottom-4 right-4 z-20 w-80 max-w-[calc(100vw-2rem)] p-4 shadow-lg animate-rise motion-reduce:animate-none">
      <div className="flex items-center justify-between gap-2">
        <Badge variant="info">New in {version}</Badge>
        <Button variant="ghost" size="icon" className="-mr-1.5 -mt-1.5 size-8" aria-label="Dismiss" onClick={() => setCard(null)}><XIcon className="size-4" /></Button>
      </div>
      <p className="mt-1 text-base font-semibold leading-snug tracking-tight">{card.title}</p>
      {card.points.length > 0 && (
        <ul className="mt-2.5 grid gap-1.5 text-[13px] text-muted-foreground">
          {card.points.map((t) => <li key={t} className="flex gap-2"><CheckIcon className="mt-0.5 size-4 shrink-0 text-success" />{t}</li>)}
        </ul>
      )}
      <Button size="sm" className="mt-4 w-full" onClick={() => { setCard(null); onOpen() }}>See all changes</Button>
    </Card>
  )
}
