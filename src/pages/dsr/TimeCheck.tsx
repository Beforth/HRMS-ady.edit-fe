import { fmtClock } from '@/lib/format'

const mins = (t: string) => { const [h, m] = t.split(':'); return +h * 60 + +m }
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

/** Reads the chosen times back in words, and warns when the server will count them as running past midnight. */
export function TimeCheck({ start, end }: { start: string; end: string }) {
  if (!start || !end) return null
  const a = mins(start), b = mins(end)
  if (a === b) return <p role="status" className="text-xs font-medium text-warning">From and To time are the same. Please check them.</p>
  const d = (b - a + 1440) % 1440
  const text = `${fmtClock(start)} to ${fmtClock(end)} · ${[d >= 60 && plural(Math.floor(d / 60), 'hour'), d % 60 > 0 && plural(d % 60, 'minute')].filter(Boolean).join(' ')}`
  return b < a
    ? <p role="status" className="text-xs font-medium text-warning">{text}. {b === 0 ? 'The To time is 12:00 midnight' : 'This runs past midnight into the next day'}. Please check AM / PM.</p>
    : <p role="status" className="text-xs text-muted-foreground">{text}</p>
}
