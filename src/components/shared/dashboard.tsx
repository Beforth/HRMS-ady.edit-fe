import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

/** One list row: soft grey box, leading avatar/chip, two lines of text, trailing badge. */
export function Row({ to, lead, title, sub, trail }: { to?: string; lead: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; trail?: React.ReactNode }) {
  const inner = (
    <>
      {lead}
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{title}</span>{sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}</span>
      {trail}
    </>
  )
  const cls = 'flex items-center gap-3 rounded-xl border bg-muted/40 px-3 py-2'
  return to ? <Link to={to} className={cn(cls, 'transition-colors hover:bg-muted')}>{inner}</Link> : <div className={cls}>{inner}</div>
}

/** Small calendar chip: blue month strip over the day number. */
export function DateChip({ iso }: { iso: string }) {
  const d = new Date(iso + 'T00:00:00')
  return (
    <span className="w-11 shrink-0 overflow-hidden rounded-lg border bg-card text-center shadow-sm">
      <span className="block bg-info text-[9px] font-bold uppercase leading-4 tracking-wide text-white">{d.toLocaleString('en-GB', { month: 'short' })}</span>
      <span className="block text-base font-bold leading-6">{d.getDate()}</span>
    </span>
  )
}

export function Empty({ icon, text, children }: { icon: React.ReactNode; text: string; children?: React.ReactNode }) {
  return <div className="grid flex-1 place-items-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground"><span className="grid size-10 place-items-center rounded-full bg-secondary [&_svg]:size-5">{icon}</span><span className="font-hand text-xl font-bold text-foreground/70">{text}</span>{children}</div>
}

/** Smooth filled line, the classic "Employee Growth" look. */
export function AreaChart({ data, height = 220 }: { data: { label: string; value: number }[]; height?: number }) {
  const W = 600, H = 200, L = 28, B = 26, T = 10
  const max = Math.max(1, ...data.map((d) => d.value))
  const top = Math.max(1, Math.ceil(max))
  const x = (i: number) => L + (i / Math.max(1, data.length - 1)) * (W - L - 6)
  const y = (v: number) => T + (1 - v / top) * (H - T - B)
  const pts = data.map((d, i) => [x(i), y(d.value)] as const)
  const line = pts.map(([px, py], i) => {
    if (!i) return `M${px},${py}`
    const [qx, qy] = pts[i - 1]; const mx = (qx + px) / 2
    return `C${mx},${qy} ${mx},${py} ${px},${py}`
  }).join(' ')
  const gid = 'ag-' + data.length
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-primary" style={{ height }} role="img" aria-label="Chart">
      <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity="0.28" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      {[0, top].map((t) => <g key={t}><line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray="3 3" /><text x={L - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="var(--muted-foreground)">{t}</text></g>)}
      <path d={`${line} L${pts[pts.length - 1][0]},${y(0)} L${pts[0][0]},${y(0)} Z`} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      {pts.map(([px, py], i) => data[i].value > 0 && <circle key={i} cx={px} cy={py} r="3" fill="var(--card)" stroke="currentColor" strokeWidth="2"><title>{`${data[i].label}: ${data[i].value}`}</title></circle>)}
      {data.map((d, i) => <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="var(--muted-foreground)">{d.label.slice(0, 3)}</text>)}
    </svg>
  )
}

/** Percent ring with the number in the middle. */
export function Ring({ value, size = 112, color = 'var(--success)', children }: { value: number; size?: number; color?: string; children?: React.ReactNode }) {
  const r = (size - 14) / 2, c = 2 * Math.PI * r, v = Math.min(100, Math.max(0, value))
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--secondary)" strokeWidth="12" /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap={v > 0 ? 'round' : 'butt'} strokeDasharray={`${(v / 100) * c} ${c}`} style={{ transition: 'stroke-dasharray .8s ease' }} /></svg>
      <span className="absolute inset-0 grid place-items-center text-center">{children}</span>
    </span>
  )
}
