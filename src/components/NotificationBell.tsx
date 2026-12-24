import { setMenuCounts } from '@/lib/menuCounts'
import { Tooltip } from '@/components/ui/tooltip'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { BellIcon, XIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import { noteMeta, TONE_CLASS } from '@/lib/notificationMeta'
import { api } from '@/lib/api'
import { onRealtime, onRealtimeOpen } from '@/lib/realtime'

interface Note { id: number; type: string; title: string; message: string; time_ago: string; link_url: string; app_path: string | null }
interface Feed { notifications: Note[]; count: number; menu_counts?: Record<string, number> }

const REFRESH_MS = 60_000

/** The bell in the top bar: unread count and the latest 10 unread, like the classic site. */
export function NotificationBell() {
  const navigate = useNavigate()
  const [feed, setFeed] = useState<Feed>({ notifications: [], count: 0 })
  const [open, setOpen] = useState(false)

  const load = useCallback(() => {
    api<Feed>('/api/app/notifications/').then((f) => { setFeed(f); setMenuCounts(f.menu_counts) }).catch(() => { /* a failed refresh keeps the last list */ })
  }, [])
  useEffect(() => {
    load()
    const t = setInterval(load, REFRESH_MS)
    window.addEventListener('focus', load)
    // the server pings the socket when something new arrives, so the bell updates at once instead of at the next refresh
    const offPing = onRealtime((d) => { if (d.type === 'notification_update') load() })
    const offOpen = onRealtimeOpen(load)
    return () => { clearInterval(t); window.removeEventListener('focus', load); offPing(); offOpen() }
  }, [load])
  useEffect(() => { if (open) load() }, [open, load])

  const act = async (path: string) => { try { await api(path, { method: 'POST' }) } finally { load() } }
  const openNote = async (n: Note) => {
    await act(`/api/app/notifications/${n.id}/read/`)
    setOpen(false)
    if (n.app_path) navigate(n.app_path)                       // the matching page of this app
    else if (n.link_url) window.location.assign(n.link_url)   // a page with no new version (or one that redirects to it)
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={feed.count ? `${feed.count} unread notifications` : 'Notifications'}
          className="relative grid size-9 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40">
          <BellIcon className="size-5" />
          {feed.count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white">
              {feed.count > 99 ? '99+' : feed.count}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 max-w-[calc(100vw-1rem)] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-semibold">Notifications{feed.count > 0 && <span className="ml-2 rounded-full bg-destructive/10 px-1.5 py-0.5 text-[11px] font-medium text-destructive">{feed.count} unread</span>}</span>
          {feed.count > 0 && <Button size="xs" variant="ghost" onClick={() => void act('/api/app/notifications/read-all/')}>Mark all read</Button>}
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {feed.notifications.map((n) => { const m = noteMeta(n.type); const Icon = m.icon; return (
            <li key={n.id} className="group flex items-start gap-1 border-b last:border-0 hover:bg-accent">
              <button type="button" className="flex min-w-0 flex-1 items-start gap-3 px-3 py-3 text-left" onClick={() => void openNote(n)}>
                <span className={cn('mt-0.5 grid size-9 shrink-0 place-items-center rounded-full', TONE_CLASS[m.tone])}><Icon className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn('text-[11px] font-semibold uppercase tracking-wide', TONE_CLASS[m.tone].split(' ')[1])}>{m.label}</span>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{n.time_ago}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] font-semibold leading-snug">{n.title}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.message}</span>
                  {(n.app_path || n.link_url) && <span className="mt-1 block text-[11px] font-medium text-primary">Open →</span>}
                </span>
              </button>
              <Tooltip content="Dismiss">
              <button type="button" aria-label="Dismiss" className="m-1.5 rounded p-1 text-muted-foreground opacity-0 hover:bg-secondary group-hover:opacity-100 focus-visible:opacity-100"
                onClick={() => void act(`/api/app/notifications/${n.id}/delete/`)}><XIcon className="size-3.5" /></button>
              </Tooltip>
            </li>
          )})}
          {feed.notifications.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">You are all caught up.</li>}
        </ul>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
