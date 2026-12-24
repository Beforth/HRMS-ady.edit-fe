import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Kbd } from '@/components/ui/kbd'
import { Spinner } from '@/components/ui/spinner'
import { SearchIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'
import { searchPages, type PageHit } from '@/lib/searchPages'
import { useAuth } from '@/auth/AuthProvider'
import { cn } from '@/lib/utils'

interface Hit extends PageHit { type?: string }
const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)

/** The search box in the top bar. Click it or press Ctrl/Cmd+K. Finds sidebar pages and quick actions right away, and records
 *  (people, leave, assets, forms…) from the server — each group only for people allowed to open it. */
export function GlobalSearch() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [records, setRecords] = useState<Hit[]>([])
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(0)
  const seq = useRef(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const term = q.trim()
  useEffect(() => {
    setActive(0)
    if (term.length < 2) { setRecords([]); setLoading(false); setFailed(false); return }
    const mine = ++seq.current
    setLoading(true)
    const t = setTimeout(() => {
      api<{ results: Hit[] }>(`/api/app/search/?q=${encodeURIComponent(term)}`)
        .then((r) => { if (mine === seq.current) { setRecords(r.results); setFailed(false) } })
        .catch(() => { if (mine === seq.current) { setRecords([]); setFailed(true) } })
        .finally(() => { if (mine === seq.current) setLoading(false) })
    }, 250)
    return () => clearTimeout(t)
  }, [term])

  const pages = useMemo(() => (user && term ? searchPages(user, term) : []), [user, term])
  const groups = useMemo(() => {
    const all: Hit[] = [...pages, ...records]
    const order: string[] = []
    all.forEach((h) => { if (!order.includes(h.group)) order.push(h.group) })
    return order.map((g) => ({ name: g, items: all.filter((h) => h.group === g) }))
  }, [pages, records])
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])

  const close = useCallback(() => { setOpen(false); setQ('') }, [])
  const go = (h: Hit) => { close(); navigate(h.url) }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && flat[active]) { e.preventDefault(); go(flat[active]!) }
  }
  useEffect(() => { document.getElementById(`gs-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active])

  let i = -1
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search"
        className="flex h-9 w-9 items-center justify-center gap-2 rounded-lg border bg-background text-sm text-muted-foreground outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-72 sm:justify-start sm:px-3">
        <SearchIcon className="size-4" />
        <span className="hidden flex-1 whitespace-nowrap text-left sm:inline">Search…</span>
        <span className="hidden shrink-0 items-center gap-1 whitespace-nowrap sm:flex"><Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd><Kbd>K</Kbd></span>
      </button>
      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent hideClose className="top-[14%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0" onKeyDown={onKeyDown}>
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">Find people, pages and records. Use the arrow keys and Enter.</DialogDescription>
          <div className="flex items-center gap-2 border-b px-4">
            <SearchIcon className="size-4 text-muted-foreground" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people, pages, records…" aria-label="Search"
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            {loading && <Spinner />}
          </div>
          <div className="max-h-[55vh] overflow-y-auto p-2">
            {term.length < 2 && pages.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Type a name, an ID, a page or an action. For example "leave", "Aman" or "add holiday".</p>}
            {term.length >= 2 && !loading && flat.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">{failed ? 'Search failed. Try again.' : 'Nothing found.'}</p>}
            {groups.map((g) => (
              <div key={g.name} className="mb-1">
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{g.name}</p>
                {g.items.map((h) => {
                  i += 1
                  const idx = i
                  return (
                    <button key={`${h.type ?? 'page'}${h.url}${h.label}`} id={`gs-${idx}`} type="button" onClick={() => go(h)} onMouseMove={() => setActive(idx)}
                      className={cn('flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm outline-none', idx === active ? 'bg-secondary' : 'hover:bg-secondary/60')}>
                      <span className="min-w-0 truncate font-medium">{h.label}</span>
                      <span className="shrink-0 truncate text-xs text-muted-foreground">{h.sub}</span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 border-t px-4 py-2 text-[11px] text-muted-foreground"><span><Kbd>↑</Kbd> <Kbd>↓</Kbd> move</span><span><Kbd>Enter</Kbd> open</span><span><Kbd>Esc</Kbd> close</span></div>
        </DialogContent>
      </Dialog>
    </>
  )
}
