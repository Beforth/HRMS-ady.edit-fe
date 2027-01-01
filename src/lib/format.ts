/** The classic pages show dates as dd/mm/yyyy (DATE_FORMAT d/m/Y) and times as "Dec 18, 2026" / "03:54 PM". */
export const fmtDate = (iso?: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '')

export const fmtDay = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : ''

export const fmtTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : ''

/** A plain clock time from the server: "17:33" -> "5:33 PM". */
export const fmtClock = (hm?: string | null) => {
  if (!hm) return ''
  const [h, m] = hm.split(':')
  return `${+h % 12 || 12}:${m} ${+h < 12 ? 'AM' : 'PM'}`
}

export const fmtDayTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).replace(/[ap]m$/, (x) => x.toUpperCase()) : ''

/** First / middle / last name: first letter capital, the rest small (AdiTya -> Aditya, D'SOUZA -> D'Souza).
 *  Same rule as tidy_name() in employees/models.py, which runs again on save. */
export const NAME_FIELDS = ['first_name', 'middle_name', 'last_name']
export const tidyName = (s: string) => s.trim().split(/\s+/).join(' ').replace(/\p{L}+/gu, (x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase())
