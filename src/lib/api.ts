// One place that talks to Django. Same address as the classic site, so the login cookie is shared.

/** Sent after every successful save or export, for "Who's Online". */
export const SAVED = 'app:saved'
export interface SavedDetail { path: string; body: unknown }

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

/** Sent when the server says "not logged in" on a page that is open; AuthProvider listens and sends the person to the login page. */
export const SESSION_EXPIRED = 'hrms:session-expired'

const cookie = (name: string) =>
  document.cookie.split('; ').find((c) => c.startsWith(name + '='))?.split('=')[1]

async function ensureCsrf() {
  if (!cookie('csrftoken')) await fetch('/api/app/csrf/', { credentials: 'same-origin' })
}

/** `body` is sent as JSON; `form` as a normal HTML form (the classic bulk endpoints read it that way). */
export async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown; form?: URLSearchParams | FormData } = {},
): Promise<T> {
  const method = opts.method ?? 'GET'
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (method !== 'GET') {
    await ensureCsrf()
    headers['X-CSRFToken'] = cookie('csrftoken') ?? ''
    if (opts.form === undefined) headers['Content-Type'] = 'application/json'
  }
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    body: opts.form ?? (opts.body === undefined ? undefined : JSON.stringify(opts.body)),
  })
  const data = await res.json().catch(() => null)
  if (res.status === 401 && !path.startsWith('/api/app/login/') && !path.startsWith('/api/app/me/')) window.dispatchEvent(new Event(SESSION_EXPIRED))
  if (!res.ok) {
    const e = data?.error
    // the message is always plain text, whatever shape an error came back in
    const text = typeof e === 'string' ? e : typeof e?.message === 'string' ? e.message : typeof data?.detail === 'string' ? data.detail : ''
    throw new ApiError(text || `Something went wrong (${res.status}).`, res.status)
  }
  if (method !== 'GET') window.dispatchEvent(new CustomEvent<SavedDetail>(SAVED, { detail: { path, body: opts.form ?? opts.body } }))
  return data as T
}

/** Posts a form to a classic download address and saves the file it sends back (the classic code stays the one place that builds it). */
export async function download(path: string, form: URLSearchParams, fallbackName: string): Promise<void> {
  await ensureCsrf()
  const res = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRFToken': cookie('csrftoken') ?? '' }, body: form })
  const type = res.headers.get('Content-Type') ?? ''
  if (!res.ok || type.includes('text/html')) throw new ApiError('The file could not be created. Check you may export, then try again.', res.status)
  window.dispatchEvent(new CustomEvent<SavedDetail>(SAVED, { detail: { path, body: undefined } }))
  const name = /filename="?([^";]+)"?/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName
  const url = URL.createObjectURL(await res.blob())
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
}
