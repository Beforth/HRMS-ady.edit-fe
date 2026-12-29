import { useEffect } from 'react'
import { SAVED } from '@/lib/api'
import { onRealtimeOpen, sendRealtime } from '@/lib/realtime'

const IDLE_AFTER_MS = 5 * 60_000
const VISIBLE_EVERY_MS = 25_000
const AWAY_EVERY_MS = 55_000 // browsers slow a background tab to about once a minute
const TYPING_FOR_MS = 30_000
const UNSAVED_FOR_MS = 10 * 60_000
const SAVED_FOR_MS = 2 * 60_000

const tabId = () => {
  try {
    let id = sessionStorage.getItem('presenceTabId')
    if (!id) { id = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('presenceTabId', id) }
    return id
  } catch { return Math.random().toString(36).slice(2, 12) }
}

/** What the "Who's Online" panel shows as the page: this page's heading, or the tab title. */
const pageLabel = () => (document.querySelector('main h1:not(.desk-greet)')?.textContent || document.title.split(' | ')[0].split(' - ')[0]).trim().slice(0, 100)

/**
 * Tells the server this person is here (active / idle / away) so they show in "Who's Online" for others.
 * Same signal and timings as the classic site's presence.js, over the socket only.
 */
export function usePresenceSignal() {
  useEffect(() => {
    const id = tabId()
    let lastInput = Date.now(), lastSentAt = 0, lastState = '', lastDoing = '', lastLabel = ''
    let typedAt = 0, savedAt = 0, typedOn = ''
    // only the fact that they typed or saved, never what
    const doing = () => {
      const now = Date.now()
      if (typedAt > savedAt && typedOn === location.pathname && now - typedAt < UNSAVED_FOR_MS) return now - typedAt < TYPING_FOR_MS ? 'typing' : 'unsaved'
      return now - savedAt < SAVED_FOR_MS ? 'saved' : ''
    }
    const state = () => (document.hidden ? 'away' : Date.now() - lastInput >= IDLE_AFTER_MS ? 'idle' : 'active')
    const send = (st: string) => {
      lastSentAt = Date.now(); lastState = st; lastDoing = doing(); lastLabel = pageLabel()
      const payload = { type: 'presence', tab_id: id, state: st, page_label: lastLabel, doing: lastDoing, idle_seconds: Math.round((Date.now() - lastInput) / 1000) }
      sendRealtime(payload) // socket down: onRealtimeOpen sends again when it is back
    }
    const tick = () => {
      const st = state()
      if (st !== lastState || doing() !== lastDoing || pageLabel() !== lastLabel || Date.now() - lastSentAt >= (st === 'away' ? AWAY_EVERY_MS : VISIBLE_EVERY_MS)) send(st)
    }
    const onInput = () => { lastInput = Date.now(); if (lastState === 'idle') tick() }
    const onType = (e: Event) => {
      const field = e.target as HTMLInputElement
      if (field.type === 'search' || /search/i.test(field.placeholder ?? '')) return
      typedAt = Date.now(); typedOn = location.pathname
    }
    const onSaved = () => { savedAt = Date.now() }
    document.addEventListener('input', onType, true)
    window.addEventListener(SAVED, onSaved)
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']
    events.forEach((n) => document.addEventListener(n, onInput, { passive: true, capture: true }))
    const onVisible = () => { if (!document.hidden) lastInput = Date.now(); tick() }
    document.addEventListener('visibilitychange', onVisible)
    const off = onRealtimeOpen(() => send(state()))
    const first = setTimeout(() => { if (!lastSentAt) tick() }, 3000)
    const every = setInterval(tick, 1000) // only sends on a change or a due heartbeat
    return () => {
      events.forEach((n) => document.removeEventListener(n, onInput, { capture: true }))
      document.removeEventListener('visibilitychange', onVisible)
      document.removeEventListener('input', onType, true); window.removeEventListener(SAVED, onSaved)
      off(); clearTimeout(first); clearInterval(every)
    }
  }, [])
}
