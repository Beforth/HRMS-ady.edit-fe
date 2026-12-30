import { useEffect } from 'react'
import { describeForm, describeSave } from '@/lib/activity'
import { SAVED, type SavedDetail } from '@/lib/api'
import { onRealtimeOpen, sendRealtime } from '@/lib/realtime'

const IDLE_AFTER_MS = 5 * 60_000
const VISIBLE_EVERY_MS = 25_000
const AWAY_EVERY_MS = 55_000 // browsers slow a background tab to about once a minute
const TYPING_FOR_MS = 30_000
const UNSAVED_FOR_MS = 10 * 60_000
const SAVED_FOR_MS = 2 * 60_000
const REDIRECT_MS = 3000

const tabId = () => {
  try {
    let id = sessionStorage.getItem('presenceTabId')
    if (!id) { id = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('presenceTabId', id) }
    return id
  } catch { return Math.random().toString(36).slice(2, 12) }
}

const popupTitle = () => [...document.querySelectorAll('[role="dialog"] h2, [role="alertdialog"] h2')].at(-1)?.textContent?.trim() ?? ''
const heading = () => (document.querySelector('main h1:not(.desk-greet)')?.textContent || document.title.split(' | ')[0].split(' - ')[0]).trim()
/** "Creating a department" while an add / edit / delete page or popup is open, otherwise null. */
const formLabel = () => describeForm(popupTitle()) ?? describeForm(heading(), location.pathname)

/**
 * Tells the server this person is here (active / idle / away) so they show in "Who's Online" for others.
 * Same signal and timings as the classic site's presence.js, over the socket only.
 */
export function usePresenceSignal() {
  useEffect(() => {
    const id = tabId()
    let lastInput = Date.now(), lastSentAt = 0, lastState = '', lastDoing = '', lastLabel = ''
    let typedAt = 0, changedAt = 0, changedOn = '', savedAt = 0, savedLabel = '', path = location.pathname
    const place = () => `${location.pathname} ${formLabel() ?? ''}` // closing a popup counts as leaving it
    // only the fact that they typed, never what
    const doing = () => {
      const now = Date.now()
      if (changedAt <= savedAt || now - changedAt >= UNSAVED_FOR_MS || changedOn !== place()) return ''
      return now - typedAt < TYPING_FOR_MS ? 'typing' : 'unsaved'
    }
    /** What the panel shows: the last save for a while, else the form that is open, else the page name. */
    const label = () => {
      const now = Date.now()
      if (location.pathname !== path) { path = location.pathname; if (now - savedAt > REDIRECT_MS) savedLabel = '' } // they moved on; a form's own redirect does not count
      if (changedAt > savedAt || now - savedAt >= SAVED_FOR_MS) savedLabel = ''
      return (savedLabel || formLabel() || heading()).slice(0, 100)
    }
    const state = () => (document.hidden ? 'away' : Date.now() - lastInput >= IDLE_AFTER_MS ? 'idle' : 'active')
    const send = (st: string) => {
      lastSentAt = Date.now(); lastState = st; lastDoing = doing(); lastLabel = label()
      const payload = { type: 'presence', tab_id: id, state: st, page_label: lastLabel, doing: lastDoing, idle_seconds: Math.round((Date.now() - lastInput) / 1000) }
      sendRealtime(payload) // socket down: onRealtimeOpen sends again when it is back
    }
    const tick = () => {
      const st = state()
      if (st !== lastState || doing() !== lastDoing || label() !== lastLabel || Date.now() - lastSentAt >= (st === 'away' ? AWAY_EVERY_MS : VISIBLE_EVERY_MS)) send(st)
    }
    const onInput = () => { lastInput = Date.now(); if (lastState === 'idle') tick() }
    const onType = (e: Event) => {
      const field = e.target as HTMLInputElement
      const named = [field.placeholder, field.ariaLabel, ...[...(field.labels ?? [])].map((l) => l.textContent)].join(' ')
      if (field.type === 'search' || /search|filter/i.test(named)) return // looking something up, not filling a form
      typedAt = changedAt = Date.now(); changedOn = place()
    }
    // dropdowns, checkboxes and switches send no "input" event; on lists they are filters, so only forms count
    const onPick = (e: Event) => {
      if (!(e.target as Element).closest?.('[role="option"], [role="checkbox"], [role="switch"], [role="radio"]') || !formLabel()) return
      changedAt = Date.now(); changedOn = place()
    }
    const onSaved = (e: Event) => {
      const { path: url, body } = (e as CustomEvent<SavedDetail>).detail
      const text = describeSave(url, body, popupTitle())
      if (text) { savedAt = Date.now(); savedLabel = text }
    }
    document.addEventListener('input', onType, true)
    document.addEventListener('click', onPick, true)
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
      document.removeEventListener('input', onType, true); document.removeEventListener('click', onPick, true); window.removeEventListener(SAVED, onSaved)
      off(); clearTimeout(first); clearInterval(every)
    }
  }, [])
}
