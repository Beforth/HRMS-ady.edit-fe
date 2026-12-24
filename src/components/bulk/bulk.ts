import { api } from '@/lib/api'

export interface BulkResult {
  done: number
  failed: number
  reasons: { reason: string; count: number }[]
}

const CHUNK = 10
const TRIES = 3
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Bulk approve/reject through the classic endpoints (`<base>/bulk-approve/`, `<base>/bulk-reject/`, e.g. base
 * `/leave` or `/daily-service-reports`): they run the normal approve/reject rules per item and send one combined
 * notification per person.
 * Small batches of 10, each retried up to 3 times if the connection drops, so one hiccup never loses the whole run.
 */
export async function runBulk(
  base: string,
  kind: 'approve' | 'reject',
  ids: number[],
  comments: string,
  onProgress: (finished: number, total: number) => void,
): Promise<BulkResult> {
  let done = 0
  let failed = 0
  const reasons = new Map<string, number>()
  const addReason = (r: string, n: number) => reasons.set(r, (reasons.get(r) ?? 0) + n)

  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK)
    const form = new URLSearchParams()
    chunk.forEach((id) => form.append('ids', String(id)))
    form.set('comments', comments)

    let sent = false
    let lastError = ''
    for (let attempt = 1; attempt <= TRIES && !sent; attempt++) {
      try {
        const r = await api<{ done: number; failed: number; reasons: { reason: string; count: number }[] }>(
          `${base}/bulk-${kind}/`,
          { method: 'POST', form },
        )
        done += r.done
        failed += r.failed
        r.reasons.forEach((x) => addReason(x.reason, x.count))
        sent = true
      } catch (e) {
        lastError = e instanceof Error ? e.message : 'Connection problem'
        if (attempt < TRIES) await wait(800 * attempt)
      }
    }
    if (!sent) {
      failed += chunk.length
      addReason(lastError || 'Connection problem', chunk.length)
    }
    onProgress(Math.min(i + CHUNK, ids.length), ids.length)
  }
  return { done, failed, reasons: [...reasons].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count) }
}
