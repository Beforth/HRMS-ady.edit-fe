import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FileInput } from '@/components/shared'
import { toast } from '@/components/ui/toast'
import { api } from '@/lib/api'

interface Info { title: string; sample: string | null; sample_url: string | null }
interface Result { message: string; details: string[] }

/** Upload a CSV or Excel file. The classic import does the work and says what it did; rows it could not use are listed. */
export default function ImportDialog({ kind, extra, onClose }: { kind: string; extra?: Record<string, string>; onClose: (imported: boolean) => void }) {
  const [info, setInfo] = useState<Info | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { api<Info>(`/api/app/imports/${kind}/`).then(setInfo).catch((e) => setError(e instanceof Error ? e.message : 'Could not open the import.')) }, [kind])

  async function go() {
    if (!file) return
    setBusy(true); setError('')
    const fd = new FormData()
    fd.append('file', file)
    Object.entries(extra ?? {}).forEach(([k, v]) => fd.append(k, v))
    try { const r = await api<Result>(`/api/app/imports/${kind}/`, { method: 'POST', form: fd }); setResult(r); toast.success(r.message) }
    catch (e) { setError(e instanceof Error ? e.message : 'The import failed.') }
    finally { setBusy(false) }
  }
  const sampleHref = info?.sample ? URL.createObjectURL(new Blob([info.sample], { type: 'text/csv' })) : info?.sample_url ?? undefined

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !busy) onClose(!!result) }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Import {info?.title.toLowerCase() ?? ''}</DialogTitle>
          <DialogDescription>Upload a CSV or Excel file (10 MB at most).{sampleHref && <> Not sure of the layout? <a className="text-primary underline" href={sampleHref} download={`${kind}-sample.csv`}>Download a sample file</a>.</>}</DialogDescription></DialogHeader>
        {!result && <FileInput aria-label="File to import" accept=".csv,.txt,.xlsx,.xls" maxMB={10} file={file} onFile={setFile} />}
        {result && <div className="grid gap-2">
          <Alert variant="success" title={result.message} />
          {result.details.length > 0 && <ul className="max-h-48 list-disc overflow-y-auto rounded-md border p-3 pl-6 text-sm text-muted-foreground">{result.details.map((d, i) => <li key={i}>{d}</li>)}</ul>}
        </div>}
        {error && <Alert variant="danger" title={error} />}
        <DialogFooter>
          {result ? <Button onClick={() => onClose(true)}>Done</Button> : <><Button variant="outline" disabled={busy} onClick={() => onClose(false)}>Cancel</Button><Button disabled={busy || !file || !info} onClick={() => void go()}>{busy ? 'Importing…' : 'Import'}</Button></>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
