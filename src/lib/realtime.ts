// One WebSocket to /ws/notifications/ for the whole app, same as the classic site's notifications-realtime.js.
// It carries "something changed" pings (bell, sidebar counts) and our presence signal.

import { isFinal, openSocket } from '@/lib/socket'

type Listener = (data: { type?: string }) => void
const listeners = new Set<Listener>()
const openers = new Set<() => void>()
let socket: WebSocket | null = null
let attempts = 0
let timer: ReturnType<typeof setTimeout> | undefined
let wanted = false

let opening = false

function retry() {
  if (!wanted || timer) return
  timer = setTimeout(() => { timer = undefined; void connect() }, Math.min(1000 * 2 ** attempts++, 30_000))
}

async function connect() {
  if (!wanted || opening || (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING))) return
  opening = true
  let s: WebSocket
  try { s = await openSocket('/ws/notifications/') } catch { retry(); return } finally { opening = false }
  if (!wanted) { s.close(); return }
  socket = s
  s.onopen = () => { attempts = 0; openers.forEach((f) => f()) }
  s.onmessage = (e) => { try { const d = JSON.parse(e.data); listeners.forEach((f) => f(d)) } catch { /* ignore a bad frame */ } }
  s.onclose = (e) => {
    if (socket !== s) return
    socket = null
    if (isFinal(e.code)) { wanted = false; return }
    retry()
  }
  s.onerror = () => s.close()
}

/** Open the socket (safe to call twice). Returns a function that closes it. */
export function startRealtime() {
  wanted = true
  void connect()
  const wake = () => { if (!document.hidden) void connect() } // a phone can silently drop it while the tab sleeps
  document.addEventListener('visibilitychange', wake)
  return () => {
    document.removeEventListener('visibilitychange', wake)
    wanted = false
    clearTimeout(timer); timer = undefined
    const s = socket; socket = null; s?.close()
  }
}

/** Send a message; false means the socket is not open. */
export function sendRealtime(payload: unknown) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return false
  socket.send(JSON.stringify(payload))
  return true
}
export const onRealtime = (f: Listener) => { listeners.add(f); return () => { listeners.delete(f) } }
export const onRealtimeOpen = (f: () => void) => { openers.add(f); return () => { openers.delete(f) } }
