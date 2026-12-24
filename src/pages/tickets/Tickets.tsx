import { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { StarIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'
import { fmtDayTime } from '@/lib/format'

interface Ticket { id: number; title: string; description: string; type: string; type_display: string; rating: number | null; created_at: string; ticket_id: string; crm_url: string }
const KINDS = [{ value: 'bug', label: 'Bug report' }, { value: 'feature', label: 'Feature request' }, { value: 'feedback', label: 'Feedback' }]
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export default function Tickets() {
  const [rows, setRows] = useState<Ticket[] | null>(null)
  const [crm, setCrm] = useState('')
  const [error, setError] = useState('')
  const [kind, setKind] = useState('bug')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [rating, setRating] = useState(0)
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api<{ rows: Ticket[]; crm_tickets_url: string }>('/api/app/tickets/').then((r) => { setRows(r.rows); setCrm(r.crm_tickets_url) }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  const feedback = kind === 'feedback'
  async function send() {
    setError('')
    if (feedback ? !rating : !title.trim()) return setError(feedback ? 'Pick a rating from 1 to 5 stars.' : 'Title is required.')
    setBusy(true)
    try {
      if (feedback) await api('/api/app/tickets/feedback/', { method: 'POST', body: { rating, comment: text } })
      else await api('/api/app/tickets/create/', { method: 'POST', body: { ticket_type: kind, title, description: text } })
      toast.success(feedback ? 'Thanks for your feedback.' : 'Ticket submitted.')
      setTitle(''); setText(''); setRating(0); load()
    } catch (e) { setError(msg(e)) } finally { setBusy(false) }
  }
  return (
    <>
      <PageHeader title="Support & Tickets" description="Report a problem, ask for a feature or rate your experience."
        actions={crm ? <Button variant="outline" asChild><a href={crm} target="_blank" rel="noreferrer">Open CRM</a></Button> : undefined} />
      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="grid content-start gap-3 p-5 xl:col-span-2">
          <Segmented value={kind} onValueChange={(v) => { setKind(v); setError('') }} options={KINDS} />
          {feedback ? (
            <div role="group" aria-label="Rating" className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-label={`${n} star${n === 1 ? '' : 's'}`} aria-pressed={rating === n} onClick={() => setRating(n)}
                  className={`rounded p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${n <= rating ? 'text-amber-500' : 'text-muted-foreground'}`}><StarIcon className="size-6" /></button>
              ))}
            </div>
          ) : <Field label="Title" required htmlFor="tk-t"><Input id="tk-t" maxLength={255} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>}
          <Field label={feedback ? 'Comment' : 'Details'} htmlFor="tk-d"><Textarea id="tk-d" rows={5} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          {error && <Alert variant="danger" title={error} />}
          <div><Button disabled={busy} onClick={() => void send()}>{busy ? 'Sending…' : feedback ? 'Send feedback' : 'Submit ticket'}</Button></div>
        </Card>
        <Card className="p-5 xl:col-span-3">
          <h2 className="mb-3 text-sm font-semibold">Your recent tickets</h2>
          {!rows ? <Skeleton className="h-32 w-full" /> : rows.length === 0 ? <EmptyState title="You have not sent any tickets yet." /> : (
            <ul className="grid gap-3">
              {rows.map((t) => (
                <li key={t.id} className="border-t pt-3 text-sm first:border-0 first:pt-0">
                  <div className="flex items-center justify-between gap-2"><span className="font-medium">{t.title}</span><Badge variant={t.type === 'bug' ? 'danger' : t.type === 'feature' ? 'info' : 'default'}>{t.type_display}</Badge></div>
                  {t.rating ? <div className="text-amber-500" aria-label={`${t.rating} out of 5`}>{'★'.repeat(t.rating)}{'☆'.repeat(5 - t.rating)}</div> : null}
                  {t.description && <p className="mt-1 whitespace-pre-line text-muted-foreground">{t.description}</p>}
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground"><span>{fmtDayTime(t.created_at)}</span>{t.ticket_id && <a className="text-primary hover:underline" href={t.crm_url} target="_blank" rel="noreferrer">View in CRM</a>}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
