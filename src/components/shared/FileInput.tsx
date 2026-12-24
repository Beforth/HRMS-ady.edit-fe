import { useId, useRef, useState } from 'react'
import { FileIcon, UploadIcon, XIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

const size = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

/** Does the file match an `accept` string like ".pdf,.doc" or "image/*"? (empty = anything) */
function typeOk(f: File, accept?: string) {
  if (!accept) return true
  const name = f.name.toLowerCase()
  return accept.split(',').map((a) => a.trim().toLowerCase()).filter(Boolean).some((a) =>
    a.startsWith('.') ? name.endsWith(a) : a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a)
}

interface Base {
  id?: string
  accept?: string
  /** Biggest file allowed, in MB. Checked in the browser before anything is uploaded. */
  maxMB?: number
  disabled?: boolean
  className?: string
  'aria-label'?: string
  /** Shown while nothing is chosen, e.g. "A logo is already set" */
  existing?: string
  /** Called with a plain sentence whenever a file is turned away, so the page can toast it too. */
  onReject?: (message: string) => void
}

function Area({ id, accept, maxMB = 10, maxFiles = 1, disabled, className, existing, onReject, value, set, 'aria-label': aria }:
  Base & { maxFiles?: number; value: File[]; set: (f: File[]) => void }) {
  const auto = useId()
  const inputId = id ?? auto
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')
  const multi = maxFiles > 1

  const take = (list: FileList | File[] | null) => {
    const incoming = Array.from(list ?? [])
    if (!incoming.length) return
    const ok: File[] = []
    let msg = ''
    for (const f of incoming) {
      if (!typeOk(f, accept)) msg = `${f.name} is not an allowed file type${accept ? ` (${accept.replace(/,/g, ', ')})` : ''}.`
      else if (f.size > maxMB * 1024 * 1024) msg = `${f.name} is ${size(f.size)}. The limit is ${maxMB} MB.`
      else ok.push(f)
    }
    const next = multi ? [...value, ...ok] : ok.slice(0, 1)
    if (multi && next.length > maxFiles) { msg = `You can add at most ${maxFiles} files.`; next.length = maxFiles }
    setError(msg)
    if (msg) onReject?.(msg)
    if (ok.length) set(next)
  }
  const open = () => { if (!disabled) input.current?.click() }

  return (
    <div className={cn('grid gap-2', className)}>
      <div role="button" tabIndex={disabled ? -1 : 0} aria-disabled={disabled} aria-describedby={error ? `${inputId}-err` : undefined}
        onClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } }}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) take(e.dataTransfer.files) }}
        className={cn('flex cursor-pointer items-center gap-3 rounded-lg border border-dashed bg-card px-3 py-3 outline-none transition-colors hover:border-primary/60 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring/40',
          over && 'border-primary bg-primary/10', error && 'border-destructive/60', disabled && 'pointer-events-none opacity-60')}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><UploadIcon className="size-4" /></span>
        <span className="min-w-0 text-sm">
          <span className="font-medium text-primary">{multi ? 'Choose files' : value.length ? 'Choose a different file' : 'Choose a file'}</span>
          <span className="text-muted-foreground"> or drag {multi ? 'them' : 'it'} here</span>
          <span className="block truncate text-xs text-muted-foreground">{existing && !value.length ? `${existing} · ` : ''}Up to {maxMB} MB{multi ? ` each, ${maxFiles} files at most` : ''}</span>
        </span>
        <input ref={input} id={inputId} type="file" className="sr-only" tabIndex={-1} accept={accept} multiple={multi} disabled={disabled} aria-label={aria}
          onClick={(e) => e.stopPropagation()} onChange={(e) => { take(e.target.files); e.target.value = '' }} />
      </div>
      {error && <p id={`${inputId}-err`} role="alert" className="text-xs text-destructive">{error}</p>}
      {value.length > 0 && (
        <ul className="grid gap-1.5">
          {value.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg border bg-secondary/40 px-3 py-1.5 text-sm">
              <FileIcon className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{size(f.size)}</span>
              <button type="button" aria-label={`Remove ${f.name}`} disabled={disabled} onClick={() => { setError(''); set(value.filter((_, j) => j !== i)) }}
                className="rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><XIcon className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** One file. Use instead of `<Input type="file">`: drag and drop, size and type are checked before upload, the chosen file is listed with a remove button. */
export function FileInput({ file, onFile, ...rest }: Base & { file: File | null; onFile: (f: File | null) => void }) {
  return <Area {...rest} value={file ? [file] : []} set={(f) => onFile(f[0] ?? null)} />
}

/** Several files (set `maxFiles`). */
export function FilesInput({ files, onFiles, maxFiles = 5, ...rest }: Base & { files: File[]; onFiles: (f: File[]) => void; maxFiles?: number }) {
  return <Area {...rest} maxFiles={maxFiles} value={files} set={onFiles} />
}
