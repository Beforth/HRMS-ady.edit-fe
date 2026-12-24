import { Tooltip, TruncatedText } from '@/components/ui/tooltip'
import { Card } from '@/components/ui/card'

export interface Point { label: string; value: number }

/** Titled box for one chart. Shows a plain message when there is nothing to draw (same as the classic page). */
export function ChartCard({ title, empty, children }: { title: string; empty?: boolean; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {empty ? <p className="py-8 text-center text-sm text-muted-foreground">Nothing to show yet.</p> : children}
    </Card>
  )
}

/** Ranked horizontal bars: one named row each, so long lists of names stay readable. */
export function BarList({ data }: { data: Point[] }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ul className="grid max-h-96 gap-2 overflow-y-auto pr-1">
      {data.map((d, i) => (
        <li key={i} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
          <TruncatedText>{d.label}</TruncatedText>
          <span className="h-2.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${(d.value / max) * 100}%` }} /></span>
          <span className="tabular-nums text-muted-foreground">{d.value}</span>
        </li>
      ))}
    </ul>
  )
}

const COLORS = ['bg-primary', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500']

/** Side-by-side bars per label, one colour per series, with a small legend. */
export function GroupedBars({ labels, series }: { labels: string[]; series: { name: string; values: number[] }[] }) {
  const max = Math.max(...series.flatMap((s) => s.values), 1)
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-4 text-xs text-muted-foreground">{series.map((s, i) => <span key={s.name} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-sm ${COLORS[i % COLORS.length]}`} />{s.name}</span>)}</div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
        {labels.map((l, li) => (
          <div key={l} className="flex flex-col items-center gap-1">
            <div className="flex h-40 w-full items-end justify-center gap-1">
              {series.map((s, si) => (
                <Tooltip key={s.name} content={`${s.name}: ${s.values[li]}`}><div className={`w-full max-w-5 rounded-t ${COLORS[si % COLORS.length]}`} style={{ height: `${(s.values[li] / max) * 100}%`, minHeight: s.values[li] ? 2 : 0 }} /></Tooltip>
              ))}
            </div>
            <span className="text-[11px] text-muted-foreground">{l}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
