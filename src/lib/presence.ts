import { useEffect } from 'react'
import { onRealtimeOpen, sendRealtime } from '@/lib/realtime'

const IDLE_AFTER_MS = 5 * 60_000
const VISIBLE_EVERY_MS = 25_000
const AWAY_EVERY_MS = 55_000 // browsers slow a background tab to about once a minute

const tabId = () => {
  try {
    let id = sessionStorage.getItem('presenceTabId')
    if (!id) { id = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('presenceTabId', id) }
    return id
  } catch { return Math.random().toString(36).slice(2, 12) }
}

/** What the "Who's Online" panel shows as the page: this page's heading, or the tab title. */
const pageLabel = () => (document.querySelector('main h1')?.textContent || document.title.split(' | ')[0].split(' - ')[0]).trim().slice(0, 100)

/**
 * Tells the server this person is here (active / idle / away) so they show in "Who's Online" for others.
 * Same signal and timings as the classic site's presence.js, over the socket only.
 */
export function usePresenceSignal() {
  useEffect(() => {
    const id = tabId()
    let lastInput = Date.now(), lastSentAt = 0, lastState = ''
    const state = () => (document.hidden ? 'away' : Date.now() - lastInput >= IDLE_AFTER_MS ? 'idle' : 'active')
    const send = (st: string) => {
      lastSentAt = Date.now(); lastState = st
      const payload = { type: 'presence', tab_id: id, state: st, page_label: pageLabel(), idle_seconds: Math.round((Date.now() - lastInput) / 1000) }
      sendRealtime(payload) // socket down: onRealtimeOpen sends again when it is back
    }
    const tick = () => {
      const st = state()
      if (st !== lastState || Date.now() - lastSentAt >= (st === 'away' ? AWAY_EVERY_MS : VISIBLE_EVERY_MS)) send(st)
    }
    const onInput = () => { lastInput = Date.now(); if (lastState === 'idle') tick() }
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']
    events.forEach((n) => document.addEventListener(n, onInput, { passive: true, capture: true }))
    const onVisible = () => { if (!document.hidden) lastInput = Date.now(); tick() }
    document.addEventListener('visibilitychange', onVisible)
    const off = onRealtimeOpen(() => send(state()))
    const first = setTimeout(() => { if (!lastSentAt) tick() }, 3000)
    const every = setInterval(tick, 5000)
    return () => {
      events.forEach((n) => document.removeEventListener(n, onInput, { capture: true }))
      document.removeEventListener('visibilitychange', onVisible)
      off(); clearTimeout(first); clearInterval(every)
    }
  }, [])
}
