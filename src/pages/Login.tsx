import { createElement, useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Field, Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { ArrowRightIcon, MoonIcon, SunIcon, SunriseIcon, TriangleAlertIcon, UserIcon } from '@/components/ui/icons'
import { useAuth } from '@/auth/AuthProvider'
import { cn } from '@/lib/utils'
import './login.css'

const LOTTIE = 'https://lottie.host/7aa42ecb-a101-4d78-8e57-7fc506ea21cd/2pjVewwRjG.lottie'
const LOTTIE_JS = 'https://unpkg.com/@lottiefiles/dotlottie-wc@latest/dist/dotlottie-wc.js'

/** One line at a time under the headline, changing every few seconds. */
const MESSAGES = [
  'Check in, apply for leave and file your daily report in a few taps.',
  'Approvals, reports and your team’s day, all in one place.',
  'Every person sees only what their role allows.',
]

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? { text: 'Good morning', Icon: SunriseIcon } : h < 17 ? { text: 'Good afternoon', Icon: SunIcon } : { text: 'Good evening', Icon: MoonIcon }
}

export default function Login() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  const [shake, setShake] = useState(0) // changes on every failed attempt so the animation replays
  const [busy, setBusy] = useState(false)
  const [caps, setCaps] = useState(false)
  const [msg, setMsg] = useState(0)
  const hi = greeting()

  // The animation player is a small web component, loaded once from the same place the classic page loads it.
  useEffect(() => {
    if (customElements.get('dotlottie-wc') || document.querySelector('script[data-lottie]')) return
    const el = Object.assign(document.createElement('script'), { type: 'module', src: LOTTIE_JS })
    el.dataset.lottie = '1'
    document.head.appendChild(el)
  }, [])
  useEffect(() => {
    const t = setInterval(() => setMsg((m) => (m + 1) % MESSAGES.length), 4500)
    return () => clearInterval(t)
  }, [])

  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/'} replace />

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setError('')
    setBusy(true)
    try {
      await login(String(f.get('username') ?? '').trim(), String(f.get('password') ?? ''), f.get('remember') === 'on')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
      setShake((n) => n + 1)
    } finally {
      setBusy(false)
    }
  }
  const watchCaps = (e: KeyboardEvent) => setCaps(e.getModifierState('CapsLock'))

  return (
    <div className="login-bg relative grid min-h-dvh place-items-center overflow-hidden p-4 sm:p-8">
      <div className="login-orb pointer-events-none absolute -left-24 top-10 size-80 rounded-full bg-primary/10 blur-3xl" />
      <div className="login-orb login-orb-b pointer-events-none absolute -right-20 bottom-0 size-96 rounded-full bg-info/10 blur-3xl" />

      <div className="relative z-10 grid w-full max-w-6xl justify-items-center gap-6">
        <header className="flex items-center gap-4">
          <img src="/static/aureole-logo.png" alt="Aureole" className="h-12 w-auto" />
          <span aria-hidden className="h-8 w-px bg-border" />
          <span className="text-2xl font-bold tracking-tight">HRMS</span>
        </header>

        {/* One wide card: the animation and product line on the left, the form on the right (the animation half hides on phones and tablets). */}
        <main className="login-rise grid w-full overflow-hidden rounded-3xl border bg-card shadow-2xl shadow-primary/10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <aside className="relative hidden flex-col items-center justify-center gap-6 overflow-hidden border-r bg-gradient-to-br from-primary/10 via-muted to-info/10 p-10 lg:flex">
            <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-16 size-72 rounded-full bg-info/10 blur-2xl" />
            <div className="login-bob relative w-full max-w-md [&_dotlottie-wc:not(:defined)]:hidden">
              {createElement('dotlottie-wc', { src: LOTTIE, speed: '1', mode: 'forward', loop: '', autoplay: '', style: { display: 'block', width: '100%', height: 360 } })}
            </div>
            <div className="relative max-w-md text-center">
              <h2 className="text-2xl font-bold leading-tight tracking-tight">Everything about your people, in one place.</h2>
              <p key={msg} className="login-fade mt-2 min-h-12 text-[15px] text-muted-foreground">{MESSAGES[msg]}</p>
              <div className="mt-2 flex justify-center gap-2">
                {MESSAGES.map((m, i) => (
                  <button key={m} type="button" aria-label={`Show message ${i + 1}`} onClick={() => setMsg(i)} className={cn('h-1.5 rounded-full transition-all', i === msg ? 'w-8 bg-primary' : 'w-3 bg-primary/25 hover:bg-primary/45')} />
                ))}
              </div>
            </div>
          </aside>
          <section className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
            <div className="mx-auto w-full max-w-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><hi.Icon className="size-3.5" />{hi.text}</span>
              <h1 className="mt-3 text-3xl font-bold tracking-tight">Welcome back</h1>
              <p className="mb-7 mt-1.5 text-[15px] text-muted-foreground">Sign in with your username or employee ID.</p>

              <form onSubmit={submit} className="grid gap-5">
                {error && <div key={shake} className="login-shake"><Alert variant="danger" title={error} /></div>}
                <Field label="Username / Employee ID" htmlFor="username">
                  <Input id="username" name="username" autoComplete="username" autoFocus placeholder="e.g. EMP1001" leftIcon={<UserIcon />} className="h-11" required />
                </Field>
                <Field label="Password" htmlFor="password">
                  <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="Enter your password" className="[&_input]:h-11" required onKeyDown={watchCaps} onKeyUp={watchCaps} onBlur={() => setCaps(false)} />
                  {caps && <p role="status" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-warning"><TriangleAlertIcon className="size-3.5" />Caps Lock is on</p>}
                </Field>
                <div className="flex items-center gap-2"><Checkbox id="remember" name="remember" /><Label htmlFor="remember" className="font-normal">Remember me for 2 weeks</Label></div>
                <Button type="submit" size="lg" loading={busy} className="h-11 w-full text-[15px]">Sign in <ArrowRightIcon /></Button>
                <p className="text-center text-[13px] text-muted-foreground">Forgot your password? Ask your administrator to reset it.</p>
              </form>
            </div>
          </section>

        </main>

      </div>
    </div>
  )
}
