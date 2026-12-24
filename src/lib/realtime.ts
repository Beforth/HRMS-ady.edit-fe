// One WebSocket to /ws/notifications/ for the whole app, same as the classic site's notifications-realtime.js.
// It carries "something changed" pings (bell, sidebar counts) and our presence signal. If it is down, callers fall back to plain requests.

type Listener = (data: { type?: string }) => void
const listeners = new Set<Listener>()
const openers = new Set<() => void>()
let socket: WebSocket | null = null
let attempts = 0
let timer: ReturnType<typeof setTimeout> | undefined
let wanted = false

function connect() {
  if (!wanted || (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING))) return
  const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/notifications/`)
  socket = s
  s.onopen = () => { attempts = 0; openers.forEach((f) => f()) }
  s.onmessage = (e) => { try { const d = JSON.parse(e.data); listeners.forEach((f) => f(d)) } catch { /* ignore a bad frame */ } }
  s.onclose = () => {
    if (socket !== s) return
    socket = null
    if (!wanted || timer) return
    timer = setTimeout(() => { timer = undefined; connect() }, Math.min(1000 * 2 ** attempts++, 30_000))
  }
  s.onerror = () => s.close()
}

/** Open the socket (safe to call twice). Returns a function that closes it. */
export function startRealtime() {
  wanted = true
  connect()
  const wake = () => { if (!document.hidden) connect() } // a phone can silently drop it while the tab sleeps
  document.addEventListener('visibilitychange', wake)
  return () => {
    document.removeEventListener('visibilitychange', wake)
    wanted = false
    clearTimeout(timer); timer = undefined
    const s = socket; socket = null; s?.close()
  }
}

/** Send a message; false means the socket is not open and the caller should use HTTP. */
export function sendRealtime(payload: unknown) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return false
  socket.send(JSON.stringify(payload))
  return true
}
export const onRealtime = (f: Listener) => { listeners.add(f); return () => { listeners.delete(f) } }
export const onRealtimeOpen = (f: () => void) => { openers.add(f); return () => { openers.delete(f) } }
