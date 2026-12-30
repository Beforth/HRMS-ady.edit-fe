import { createElement } from 'react'
import type { UpdateRelease, UpdateSection } from '@/components/ui/update-brief'

/** One release as /api/app/whats-new/ sends it. `date_from` is set when a release covers a span of days. */
export interface Release { version: string; date: string; date_from: string; html: string }

const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', o)

/** "24 – 30 December 2026", "28 November – 3 December 2026", or one plain day. */
export function releaseDates({ date, date_from: from }: Pick<Release, 'date' | 'date_from'>) {
  if (!date) return ''
  const full = day(date, { day: 'numeric', month: 'long', year: 'numeric' })
  if (!from || from === date) return full
  const sameYear = from.slice(0, 4) === date.slice(0, 4), sameMonth = from.slice(0, 7) === date.slice(0, 7)
  return `${day(from, { day: 'numeric', ...(!sameMonth && { month: 'long' }), ...(!sameYear && { year: 'numeric' }) })} – ${full}`
}

/** Plain text of a note, with code kept between backticks (the box shows those as code). */
function plain(el: Element, skip?: Element | null) {
  const copy = el.cloneNode(true) as Element
  if (skip) copy.firstElementChild?.remove()
  copy.querySelectorAll('code').forEach((c) => { c.textContent = `\`${c.textContent}\`` })
  return (copy.textContent ?? '').trim()
}

/** The server sends notes as HTML (markdown_to_html in employees/utils.py); the box wants headings and points. */
export function toUpdate(r: Release): UpdateRelease {
  const doc = new DOMParser().parseFromString(r.html, 'text/html')
  const sections: UpdateSection[] = []
  const notes = new Map<UpdateSection, string>()
  let title: string | undefined
  const current = () => sections.at(-1) ?? (sections.push({ title: 'Changes' }), sections[0]!)
  for (const el of doc.body.children) {
    if (el.matches('.wn-focus')) title = plain(el)
    else if (el.matches('p') && /^##? /.test(el.textContent ?? '')) sections.push({ title: plain(el).replace(/^##? /, '') }) // v1.0.4 has a heading the server does not convert
    else if (el.matches('h3, h4')) {
      const href = el.querySelector('use')?.getAttribute('href')
      sections.push({
        title: plain(el),
        icon: href ? createElement('svg', { className: 'fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]', 'aria-hidden': true }, createElement('use', { href })) : undefined,
      })
    } else if (el.matches('ul, ol')) {
      const items = [...el.querySelectorAll('li')].map((li) => {
        const lead = li.firstChild instanceof Element && li.firstChild.matches('strong') ? li.firstChild : null
        return { title: lead ? plain(lead) : '', text: plain(li, lead) }
      })
      const s = current(); s.items = [...(s.items ?? []), ...items]
    } else { const s = current(); notes.set(s, (notes.get(s) ?? '') + el.outerHTML) } // paragraphs, callouts and tables, already escaped by the server
  }
  notes.forEach((html, s) => { s.note = createElement('div', { className: 'grid gap-2 [&_code]:rounded [&_code]:bg-secondary [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.86em] [&_table]:block [&_table]:overflow-x-auto [&_:is(td,th)]:py-1.5 [&_:is(td,th)]:pe-5 [&_:is(td,th)]:text-start [&_:is(td,th)]:align-top', dangerouslySetInnerHTML: { __html: html } }) })
  return { version: r.version, date: releaseDates(r), title, sections }
}
