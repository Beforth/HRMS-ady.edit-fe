import { useCallback, useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CheckIcon, XIcon } from '@/components/ui/icons'
import { Skeleton } from '@/components/ui/skeleton'
import { UpdateBriefDialog, type UpdateRelease } from '@/components/ui/update-brief'
import { api } from '@/lib/api'
import { releaseDates, toUpdate, type Release } from '@/lib/releaseNotes'

/** Release notes in befui's Update brief, newest first; older ones load on scroll. Opened from the version number in the sidebar or from WhatsNewCard, never by itself. */
export function WhatsNew({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [releases, setReleases] = useState<UpdateRelease[] | null>(null)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async (offset: number) => {
    setError('')
    try {
      const r = await api<{ versions: Release[]; has_more: boolean }>(`/api/app/whats-new/?offset=${offset}`)
      const next = r.versions.map(toUpdate)
      setReleases((v) => (offset ? [...(v ?? []), ...next] : next)); setMore(r.has_more)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load the release notes.') }
  }, [])
  useEffect(() => { if (open && releases === null) void load(0) }, [open, releases, load])
  const count = releases?.length ?? 0
  return (
    <UpdateBriefDialog open={open} onOpenChange={(o) => { if (!o) onClose() }} releases={releases ?? []} onMore={more && !error ? () => void load(count) : undefined}>
      {error ? <div className="grid justify-items-start gap-3"><Alert variant="danger" title={error} /><Button size="sm" variant="outline" onClick={() => void load(count)}>Try again</Button></div>
        : releases === null ? <Skeleton className="h-48 w-full" />
        : count === 0 ? <p className="text-sm text-muted-foreground">No release notes yet.</p> : undefined}
    </UpdateBriefDialog>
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
  const [card, setCard] = useState<{ title: string; dates: string; points: string[] } | null>(null)
  useEffect(() => {
    if (!isBigRelease(version) || localStorage.getItem(cardKey(version))) return
    api<{ versions: Release[] }>('/api/app/whats-new/?offset=0').then((r) => {
      const v = r.versions.find((x) => x.version === version)
      if (!v) return // notes not loaded on the server yet (seed_versions): try again on the next visit
      const u = toUpdate(v)
      const points = u.sections.flatMap((x) => x.items ?? []).filter((x) => x.title).slice(0, 3).map((x) => x.title.replace(/[.:]$/, ''))
      localStorage.setItem(cardKey(version), '1')
      setCard({ title: u.title || 'Improvements and fixes', dates: releaseDates(v), points })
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
      {card.dates && <p className="mt-0.5 text-xs text-muted-foreground">{card.dates}</p>}
      {card.points.length > 0 && (
        <ul className="mt-2.5 grid gap-1.5 text-[13px] text-muted-foreground">
          {card.points.map((t) => <li key={t} className="flex gap-2"><CheckIcon className="mt-0.5 size-4 shrink-0 text-success" />{t}</li>)}
        </ul>
      )}
      <Button size="sm" className="mt-4 w-full" onClick={() => { setCard(null); onOpen() }}>See all changes</Button>
    </Card>
  )
}
