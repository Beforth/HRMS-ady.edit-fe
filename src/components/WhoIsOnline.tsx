import { useEffect, useRef, useState } from 'react'
import { Avatar, type AvatarStatus } from '@/components/ui/avatar'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/dialog'
import { RadioIcon, UserXIcon, UsersIcon } from '@/components/ui/icons'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip } from '@/components/ui/tooltip'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

interface Person { user_id: number; name: string; avatar_url: string | null; page_label: string; state: 'active' | 'idle' | 'away'; idle_seconds: number }

const STATE: Record<Person['state'], { label: string; dot: AvatarStatus; pill: string }> = {
  active: { label: 'Active', dot: 'online', pill: 'bg-success/10 text-success' },
  idle: { label: 'Idle', dot: 'away', pill: 'bg-warning/15 text-warning' },
  away: { label: 'Away', dot: 'offline', pill: 'bg-secondary text-muted-foreground' },
}

/** "11s ago", "Idle 7m", "Away 1h". */
function ago(state: Person['state'], secs: number) {
  const m = Math.floor(secs / 60), h = Math.floor(m / 60), t = h >= 1 ? `${h}h` : `${Math.max(m, 1)}m`
  return state === 'away' ? `Away ${t}` : state === 'idle' ? `Idle ${t}` : secs < 60 ? `${secs}s ago` : `${m}m ago`
}

/** Top-bar icon that opens a side panel of everyone online now, with the page they are on (same as the classic "Who's Online"). */
export function WhoIsOnline() {
  const [open, setOpen] = useState(false)
  const [people, setPeople] = useState<Person[] | null>(null)
  const [shownAt, setShownAt] = useState(0)
  const [, tick] = useState(0)
  const show = (list: Person[]) => { setPeople(list); setShownAt(Date.now()) }
  const socketUp = useRef(false)

  useEffect(() => {
    if (!open) return
    let closed = false, ws: WebSocket | null = null, poll: ReturnType<typeof setInterval> | undefined, retry: ReturnType<typeof setTimeout> | undefined, tries = 0
    const fetchOnce = () => api<{ users: Person[] }>('/api/presence/list/').then((r) => !closed && show(r.users)).catch(() => { /* keep the last list */ })
    const startPolling = () => { if (!poll) { void fetchOnce(); poll = setInterval(() => void fetchOnce(), 8000) } }
    const connect = () => {
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/presence/`)
      const s = ws
      s.onopen = () => { tries = 0; socketUp.current = true; clearInterval(poll); poll = undefined }
      s.onmessage = (e) => { try { const d = JSON.parse(e.data); if (d.type === 'presence_list') show(d.users ?? []) } catch { /* bad frame */ } }
      s.onclose = () => {
        socketUp.current = false
        if (closed || ws !== s) return
        startPolling()
        retry = setTimeout(connect, Math.min(1000 * 2 ** tries++, 15_000))
      }
      s.onerror = () => s.close()
    }
    startPolling(); connect()
    const clock = setInterval(() => tick((n) => n + 1), 1000)
    return () => { closed = true; clearInterval(poll); clearTimeout(retry); clearInterval(clock); const s = ws; ws = null; s?.close() }
  }, [open])

  const extra = Math.floor((Date.now() - shownAt) / 1000)
  return (
    <>
      <Tooltip content="Who's Online">
        <button type="button" aria-label="Who's Online" onClick={() => setOpen(true)} className="hidden size-9 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 md:grid">
          <UsersIcon className="size-5" />
        </button>
      </Tooltip>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="gap-0 p-0">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle className="flex items-center gap-2"><UsersIcon className="size-4 text-primary" /> Who's Online{people && people.length > 0 && <span className="text-sm font-normal text-muted-foreground">({people.length})</span>}</SheetTitle>
            <SheetDescription>Everyone signed in right now, and the page they are on.</SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {people === null && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            {people?.length === 0 && (
              <div className="grid place-items-center gap-2 py-12 text-sm text-muted-foreground"><UserXIcon className="size-7 opacity-50" />No one else is online right now</div>
            )}
            {people?.map((u) => {
              const st = STATE[u.state] ?? STATE.active
              return (
                <div key={u.user_id} className="flex items-center gap-3 rounded-xl border bg-muted/40 px-3 py-2.5 transition-colors hover:bg-muted">
                  <Avatar name={u.name} src={u.avatar_url ?? undefined} size="md" status={st.dot} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{u.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-primary"><RadioIcon className="size-3" /><span className="truncate">{u.page_label || 'Active'}</span></p>
                  </div>
                  <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums', st.pill)}>{ago(u.state, (u.idle_seconds || 0) + extra)}</span>
                </div>
              )
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
