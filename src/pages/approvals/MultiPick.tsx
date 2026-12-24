import { useMemo, useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export interface Pick { id: number; label: string; sub?: string }

/** A searchable list with ticks. "Tick shown" ticks only what the search currently shows. */
export function MultiPick({ items, selected, onChange, placeholder = 'Search', max = 'max-h-64', empty = 'Nothing to pick.', single = false }: {
  items: Pick[]; selected: Set<number>; onChange: (s: Set<number>) => void; placeholder?: string; max?: string; empty?: string; single?: boolean
}) {
  const [q, setQ] = useState('')
  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return s ? items.filter((i) => `${i.label} ${i.sub ?? ''}`.toLowerCase().includes(s)) : items }, [items, q])
  const flip = (id: number) => { if (single) { onChange(selected.has(id) ? new Set() : new Set([id])); return } const n = new Set(selected); if (!n.delete(id)) n.add(id); onChange(n) }
  const allShown = shown.length > 0 && shown.every((i) => selected.has(i.id))
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label={placeholder} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        {!single && <Button type="button" size="xs" variant="outline" disabled={shown.length === 0} onClick={() => { const n = new Set(selected); shown.forEach((i) => (allShown ? n.delete(i.id) : n.add(i.id))); onChange(n) }}>{allShown ? 'Clear shown' : 'Tick shown'}</Button>}
        {!single && <Badge variant="primary">{selected.size} selected</Badge>}
      </div>
      <ul className={`${max} overflow-y-auto rounded-lg border bg-card`}>
        {shown.length === 0 && <li className="p-4 text-center text-sm text-muted-foreground">{items.length === 0 ? empty : 'No match.'}</li>}
        {shown.map((i) => (
          <li key={i.id}><label className="flex cursor-pointer items-center gap-3 border-b px-3 py-2 text-sm last:border-0 hover:bg-muted/50">
            <Checkbox checked={selected.has(i.id)} onCheckedChange={() => flip(i.id)} />
            <span className="flex-1">{i.label}{i.sub && <span className="ml-2 text-xs text-muted-foreground">{i.sub}</span>}</span>
          </label></li>
        ))}
      </ul>
    </div>
  )
}
