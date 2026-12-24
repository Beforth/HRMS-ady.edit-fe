import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PlusIcon } from '@/components/ui/icons'
import { api } from '@/lib/api'

interface Row { id: number; name: string; code: string; entity_type: string; pattern: string; reset_counter: string; next_value: number; is_active: boolean }
interface Ch { value: string; label: string }
interface List { rows: Row[]; entity_types: Ch[]; resets: Ch[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')


export default function NumberingSeries() {
  const [d, setD] = useState<List | null>(null)
  const [error, setError] = useState('')
  const nav = useNavigate()
  const load = useCallback(() => { api<List>('/api/app/numbering-series/').then((r) => { setD(r); setError('') }).catch((e) => setError(msg(e))) }, [])
  useEffect(load, [load])
  return (
    <>
      <PageHeader title="Numbering Series" description="How IDs such as lead or customer numbers are built. Super administrators only." actions={<Button onClick={() => nav('/numbering-series/new')}><PlusIcon /> New series</Button>} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {!d && !error ? <div className="grid gap-2 p-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          : !d ? null : d.rows.length === 0 ? <div className="p-6"><EmptyState title="No numbering series yet." /></div> : (
            <div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Code</TableHead><TableHead>Used for</TableHead><TableHead>Pattern</TableHead><TableHead>Restarts</TableHead><TableHead>Next</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{d.rows.map((s) => (
                <TableRow key={s.id}><TableCell className="font-medium">{s.name}</TableCell><TableCell><code>{s.code}</code></TableCell><TableCell>{s.entity_type}</TableCell>
                  <TableCell><code>{s.pattern}</code></TableCell><TableCell>{s.reset_counter}</TableCell><TableCell>{s.next_value}</TableCell>
                  <TableCell><Badge variant={s.is_active ? 'success' : 'default'}>{s.is_active ? 'Active' : 'Off'}</Badge></TableCell></TableRow>
              ))}</TableBody>
            </Table></div>
          )}
      </Card>
    </>
  )
}
