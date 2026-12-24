import { useMemo, useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface Perm {
  id: number; code: string; name: string; category: string; description: string
  category_label?: string; level?: number; requires_approval?: boolean; roles?: { id: number; name: string }[]; direct_users?: number
}

/** Permissions grouped by category with a search box and "tick the whole group". `locked` ids are shown ticked and cannot change. */
export function PermissionPicker({ catalog, selected, onChange, locked, disabled }: {
  catalog: Perm[]; selected: Set<number>; onChange: (s: Set<number>) => void; locked?: Set<number>; disabled?: boolean
}) {
  const [q, setQ] = useState('')
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase()
    const m = new Map<string, Perm[]>()
    for (const p of catalog) if (!s || `${p.code} ${p.name} ${p.description}`.toLowerCase().includes(s)) m.set(p.category, [...(m.get(p.category) ?? []), p])
    return [...m.entries()]
  }, [catalog, q])
  const flip = (ids: number[], on: boolean) => { const n = new Set(selected); ids.forEach((i) => (on ? n.add(i) : n.delete(i))); onChange(n) }
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3">
        <Input aria-label="Search permissions" placeholder="Search permissions" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Badge variant="primary">{selected.size} selected</Badge>
      </div>
      <div className="grid max-h-[34rem] gap-3 overflow-y-auto rounded-lg border bg-muted/30 p-3">
        {groups.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No permission matches.</p>}
        {groups.map(([cat, items]) => {
          const free = items.filter((p) => !locked?.has(p.id)).map((p) => p.id)
          const all = free.length > 0 && free.every((i) => selected.has(i))
          return (
            <section key={cat} className="rounded-lg border bg-card">
              <label className="flex cursor-pointer items-center gap-2 border-b bg-muted/40 px-3 py-2 text-sm font-semibold capitalize">
                <Checkbox checked={all} disabled={disabled || free.length === 0} onCheckedChange={(v) => flip(free, v === true)} aria-label={`Tick all ${cat}`} /> {cat}
                <span className="ml-auto text-xs font-normal normal-case text-muted-foreground">{items.filter((p) => selected.has(p.id)).length}/{items.length}</span>
              </label>
              <ul className="grid gap-px sm:grid-cols-2 2xl:grid-cols-3">
                {items.map((p) => {
                  const lock = locked?.has(p.id)
                  return (
                    <li key={p.id}>
                      <label className={cn('flex cursor-pointer items-start gap-2 px-3 py-2 text-sm hover:bg-muted/50', lock && 'opacity-60')}>
                        <Checkbox className="mt-0.5" checked={lock || selected.has(p.id)} disabled={disabled || lock} onCheckedChange={(v) => flip([p.id], v === true)} />
                        <span className="min-w-0"><span className="block font-medium">{p.name}</span><code className="text-[11px] text-muted-foreground">{p.code}</code></span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
