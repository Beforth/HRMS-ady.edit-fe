import { api } from '@/lib/api'

// VITE_WS_URL is the Django server's socket address (needed on Vercel, which does not carry WebSockets).
// Without it, sockets go to this site's own address, as in local development.
const base = import.meta.env.VITE_WS_URL || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/presence/`

export const socketUrl = (path: string) => new URL(path, base).href

/** Close codes after which retrying cannot help: signed out, not allowed. */
export const isFinal = (code: number) => code === 4401 || code === 4403

/**
 * A signed-in WebSocket. The login cookie is not sent to another address, so each connect first gets a
 * one-minute ticket and passes it as a sub-protocol (which, unlike the address, is not logged).
 */
export async function openSocket(path: string) {
  const { ticket } = await api<{ ticket: string }>('/api/app/ws-ticket/', { method: 'POST', body: {} })
  return new WebSocket(socketUrl(path), ['ticket', ticket])
}
