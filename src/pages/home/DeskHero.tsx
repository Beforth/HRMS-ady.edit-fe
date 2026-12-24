import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheckIcon, CheckIcon, UserPlusIcon } from '@/components/ui/icons'
import './desk-hero.css'

export interface HeroButton { label: string; to: string; icon: 'user-plus' | 'calendar' }
const icon = (i: HeroButton['icon']) => (i === 'user-plus' ? <UserPlusIcon /> : <CalendarCheckIcon />)
const hours = (from: string, to: string | null) => {
  const m = Math.max(0, Math.floor(((to ? new Date(to) : new Date()).getTime() - new Date(from).getTime()) / 60000))
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** The paper-notes-on-a-desk card from the classic dashboards (calendar, mug, greeting, "waiting for you", "my day", quote). */
export default function DeskHero({ name, approvals, approvalsTo, aside, buttons, checkin, quote, birthday }: {
  name: string; approvals: number; approvalsTo: string; aside?: string; buttons: [HeroButton, HeroButton]
  checkin: { in: string | null; out: string | null } | null; quote: string; birthday?: boolean
}) {
  const [, tick] = useState(0)
  useEffect(() => { if (!checkin?.in || checkin.out) return; const t = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(t) }, [checkin])
  const now = new Date(); const h = now.getHours()
  const greet = birthday ? `Happy birthday, ${name}!` : `${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, ${name}`
  return (
    <section className={`desk-hero desk-hero--wide${birthday ? ' is-bday' : ''} @2xl:col-span-2 @6xl:col-span-12 @6xl:h-64`} aria-label="Today at a glance">
      <div className="desk-side" aria-hidden="true">
        <div className="desk-cal"><div className="desk-cal__m">{now.toLocaleString('en-GB', { month: 'short' })}</div><div className="desk-cal__d">{now.getDate()}</div><div className="desk-cal__w">{now.toLocaleString('en-GB', { weekday: 'long' })}</div></div>
        <svg className="desk-mug" viewBox="0 0 80 80"><g className="desk-steam" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M28 24c-4-5 4-7 0-12M42 24c-4-5 4-7 0-12" /></g><path d="M14 30h42v26a12 12 0 01-12 12H26A12 12 0 0114 56z" fill="#fff" /><path d="M56 36h4a8 8 0 010 18h-4" fill="none" stroke="#fff" strokeWidth="5" /><path d="M14 40h42" stroke="#d4262c" strokeWidth="5" /></svg>
      </div>

      <div className="desk-note desk-y">
        <span className="desk-pin" />
        <h1 className="desk-greet">{greet}</h1>
        <p className="desk-sub">{approvals ? `${approvals} approval${approvals === 1 ? '' : 's'} waiting for you.` : quote}</p>
        <div className="desk-btns">
          {buttons.map((b, i) => <Link key={b.label} to={b.to} className={i ? 'desk-btn desk-btn--o' : 'desk-btn'}>{icon(b.icon)}{b.label}</Link>)}
        </div>
      </div>

      <div className="desk-col">
        <Link to={approvalsTo} className="desk-note desk-g desk-link">
          <span className="desk-pin" />
          <span className="desk-mini">Waiting for you</span>
          <span className="desk-row">
            {approvals ? <span className="desk-circ">{approvals}</span> : <span className="desk-circ desk-circ--ok"><CheckIcon /></span>}
            <span className="desk-txt">{approvals ? `approval${approvals === 1 ? '' : 's'}` : 'All clear'}{aside && <><br /><em>{aside}</em></>}</span>
          </span>
        </Link>
        {checkin && (
          <Link to="/attendance/check-in-out" className="desk-note desk-b desk-link">
            <span className="desk-tape" />
            <span className="desk-mini">{checkin.in ? (checkin.out ? 'Worked today' : 'Working for') : 'My day'}</span>
            <b className="desk-hrs">{checkin.in ? hours(checkin.in, checkin.out) : 'Not in yet'}</b>
            <span className="desk-txt"><em>{checkin.in ? `in ${clock(checkin.in)}${checkin.out ? ` · out ${clock(checkin.out)}` : ' · tap to check out'}` : 'tap to check in'}</em></span>
          </Link>
        )}
        {quote && (
          <div className="desk-note desk-p">
            <span className="desk-pin" />
            <span className="desk-mini">Today</span>
            <span className="desk-quote">“{quote}”</span>
          </div>
        )}
      </div>
    </section>
  )
}
