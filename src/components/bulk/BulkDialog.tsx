import { useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/input'
import { runBulk, type BulkResult } from './bulk'

/** Approve or reject many requests at once, with a progress bar. Stays open on problems so the reasons can be read. */
export function BulkDialog({
  kind, ids, base, noun, onClose,
}: { kind: 'approve' | 'reject'; ids: number[]; base: string; noun: string; onClose: (changed: boolean) => void }) {
  const [comments, setComments] = useState('')
  const [phase, setPhase] = useState<'ask' | 'run' | 'done'>('ask')
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<BulkResult | null>(null)
  const [error, setError] = useState('')
  const approve = kind === 'approve'

  async function start() {
    if (!approve && !comments.trim()) {
      setError('A reason is required to reject.')
      return
    }
    setError('')
    setPhase('run')
    const r = await runBulk(base, kind, ids, comments.trim(), (f, t) => setProgress(Math.round((f / t) * 100)))
    setResult(r)
    setPhase('done')
  }

  const n = ids.length
  return (
    <Dialog open onOpenChange={(open) => { if (!open && phase !== 'run') onClose(phase === 'done') }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{approve ? 'Approve' : 'Reject'} {n} {noun}{n === 1 ? '' : 's'}</DialogTitle>
          <DialogDescription>
            {phase === 'ask' && (approve
              ? 'Each request is checked on its own, exactly like approving it one by one.'
              : 'Each request is rejected with the reason below.')}
            {phase === 'run' && 'Please keep this page open until it finishes.'}
          </DialogDescription>
        </DialogHeader>

        {phase === 'ask' && (
          <div className="grid gap-3">
            {error && <Alert variant="danger" title={error} />}
            <Field label={approve ? 'Comments (optional)' : 'Reason (required)'} htmlFor="bulk-comments">
              <Textarea id="bulk-comments" rows={3} value={comments} onChange={(e) => setComments(e.target.value)} autoFocus />
            </Field>
          </div>
        )}

        {phase === 'run' && (
          <div className="grid gap-2">
            <Progress value={progress} aria-label="Progress" />
            <p className="text-[13px] text-muted-foreground">{progress}% done</p>
          </div>
        )}

        {phase === 'done' && result && (
          <div className="grid gap-3">
            <Alert variant={result.failed ? 'warning' : 'success'} title={`${result.done} done${result.failed ? `, ${result.failed} skipped` : ''}.`}>
              {result.reasons.length > 0 && (
                <ul className="mt-1 list-disc pl-4">
                  {result.reasons.map((r) => (
                    <li key={r.reason}>{r.count} × {r.reason}</li>
                  ))}
                </ul>
              )}
            </Alert>
          </div>
        )}

        <DialogFooter>
          {phase === 'ask' && (
            <>
              <Button variant="outline" onClick={() => onClose(false)}>Cancel</Button>
              <Button variant={approve ? 'primary' : 'destructive'} onClick={start}>
                {approve ? 'Approve' : 'Reject'} {n}
              </Button>
            </>
          )}
          {phase === 'run' && <Button disabled loading>Working…</Button>}
          {phase === 'done' && <Button onClick={() => onClose(true)}>Close</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
