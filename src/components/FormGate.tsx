import { Alert } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'

/** What an add/edit page shows until its form can be drawn: a loading box, or the reason it cannot open. */
export function FormGate({ loading, error, missing, what }: { loading: boolean; error: string; missing?: boolean; what: string }) {
  if (error) return <Alert variant="danger" title={error} />
  if (missing) return <Alert variant="danger" title={`This ${what} was not found.`} />
  return loading ? <Skeleton className="h-64 max-w-2xl" /> : null
}
