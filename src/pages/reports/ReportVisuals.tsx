import { useMemo } from 'react'
import { AreaChart, AutoStat, Panel, StatGrid } from '@/components/shared'
import { DonutChart } from '@/components/ui/charts'
import { ListChecksIcon, PieChartIcon, ScaleIcon, TimerIcon } from '@/components/ui/icons'
import { BarList, GroupedBars, type Point } from './charts'

type Cell = string | number | null
export interface VizCol { label: string; kind: 'text' | 'num' | 'money' | 'status' }
interface Props { columns: VizCol[]; rows: Cell[][]; totals: Cell[] | null; noun: string; sortCol?: number }

const isNum = (k: VizCol['kind']) => k === 'num' || k === 'money'
const MONTHLY = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[ -]?\d{2,4}$|^\d{4}-\d{2}/i
/** Averages and percentages must not be added up. */
const RATIO = /avg|average|rate|%|percent|per |time|days to|share/i
const nf = (v: number, money: boolean) => v.toLocaleString('en-IN', { maximumFractionDigits: money ? 0 : 1 })

/**
 * Turns the table of any report into something you can read at a glance: summary cards, one chart that fits the data
 * (a line for months, a ring for a few groups, bars for the rest) and a few plain sentences. Nothing here is per report;
 * it reads the column kinds, so a new report in the registry gets this for free.
 */
export function ReportVisuals({ columns, rows, totals, noun, sortCol }: Props) {
  const v = useMemo(() => {
    if (!rows.length) return null
    const labelIdx = Math.max(0, columns.findIndex((c) => c.kind === 'text'))
    const nums = columns.map((c, i) => (isNum(c.kind) ? i : -1)).filter((i) => i >= 0 && i !== labelIdx)
    const statusIdx = columns.findIndex((c) => c.kind === 'status')
    const label = (r: Cell[]) => String(r[labelIdx] ?? '—')
    const val = (r: Cell[], i: number) => Number(r[i]) || 0

    // cards: how many, then up to three number columns (summed, or averaged when the column is already an average)
    const cards = nums.slice(0, 3).map((i) => {
      const money = columns[i].kind === 'money'
      const ratio = RATIO.test(columns[i].label)
      const fromTotals = totals && typeof totals[i] === 'number' && !ratio ? Number(totals[i]) : null
      const sum = rows.reduce((n, r) => n + val(r, i), 0)
      const value = fromTotals ?? (ratio ? sum / rows.length : sum)
      return { label: ratio ? `Average ${columns[i].label.toLowerCase()}` : `Total ${columns[i].label.toLowerCase()}`, value: nf(value, money), prefix: money ? '₹' : '' }
    })

    const primary = sortCol !== undefined && nums.includes(sortCol) ? sortCol : nums.find((i) => !RATIO.test(columns[i].label)) ?? nums[0]
    const monthly = rows.length >= 3 && rows.every((r) => MONTHLY.test(label(r)))
    let chart: null | { kind: 'area'; title: string; data: Point[] } | { kind: 'grouped'; title: string; labels: string[]; series: { name: string; values: number[] }[] }
      | { kind: 'donut'; title: string; data: Point[] } | { kind: 'bars'; title: string; data: Point[] } = null
    let facts: string[] = []

    if (monthly && nums.length) {
      const use = nums.filter((i) => !RATIO.test(columns[i].label)).slice(0, 3)
      if (use.length >= 2) chart = { kind: 'grouped', title: `${use.map((i) => columns[i].label).join(' vs ')} by month`, labels: rows.map(label), series: use.map((i) => ({ name: columns[i].label, values: rows.map((r) => val(r, i)) })) }
      else if (primary !== undefined) chart = { kind: 'area', title: `${columns[primary].label} by month`, data: rows.map((r) => ({ label: label(r), value: val(r, primary) })) }
      if (primary !== undefined) {
        const pts = rows.map((r) => ({ l: label(r), n: val(r, primary) }))
        const best = pts.reduce((a, b) => (b.n > a.n ? b : a))
        facts = [`Highest: ${best.l} (${nf(best.n, false)} ${columns[primary].label.toLowerCase()}).`]
        if (pts.length > 1) { const last = pts[pts.length - 1], prev = pts[pts.length - 2]; facts.push(`${last.l} is ${last.n === prev.n ? 'the same as' : last.n > prev.n ? 'up from' : 'down from'} ${prev.l} (${nf(prev.n, false)} → ${nf(last.n, false)}).`) }
      }
    } else if (primary !== undefined && statusIdx < 0) {
      const col = columns[primary]
      const all = rows.map((r) => ({ label: label(r), value: val(r, primary) })).filter((p) => p.value > 0).sort((a, b) => b.value - a.value)
      const sum = all.reduce((n, p) => n + p.value, 0)
      if (all.length) {
        chart = all.length <= 6 && !RATIO.test(col.label) ? { kind: 'donut', title: `${col.label} by ${columns[labelIdx].label.toLowerCase()}`, data: all } : { kind: 'bars', title: all.length > 10 ? `Top 10 by ${col.label.toLowerCase()}` : `By ${col.label.toLowerCase()}`, data: all.slice(0, 10) }
        const top = all[0]
        facts = [`${top.label} is highest with ${nf(top.value, col.kind === 'money')} ${col.label.toLowerCase()}${!RATIO.test(col.label) && sum ? ` (${Math.round((top.value / sum) * 100)}% of all)` : ''}.`]
        if (all.length >= 4 && !RATIO.test(col.label) && sum) facts.push(`The top 3 together make up ${Math.round((all.slice(0, 3).reduce((n, p) => n + p.value, 0) / sum) * 100)}%.`)
        if (all.length > 1) facts.push(`Lowest: ${all[all.length - 1].label} (${nf(all[all.length - 1].value, col.kind === 'money')}).`)
      }
    } else if (statusIdx >= 0) {
      // a status column (Present / Late / Absent...) tells more than the numbers next to it
      const count = new Map<string, number>()
      rows.forEach((r) => count.set(String(r[statusIdx] ?? '—'), (count.get(String(r[statusIdx] ?? '—')) ?? 0) + 1))
      const data = [...count].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
      if (data.length > 1) { chart = { kind: 'donut', title: `By ${columns[statusIdx].label.toLowerCase()}`, data }; facts = [`${data[0].label} is the most common (${data[0].value} of ${rows.length}).`] }
    }
    return { cards, chart, facts }
  }, [columns, rows, totals, sortCol])

  if (!v) return null
  const icons = [<PieChartIcon key="a" />, <TimerIcon key="b" />, <ScaleIcon key="c" />]
  return (
    <div className="mb-4 grid gap-4 print:hidden">
      <StatGrid className="mb-0">
        <AutoStat label={`Total ${rowsNoun(noun, rows.length)}`} value={rows.length.toLocaleString('en-IN')} icon={<ListChecksIcon />} tone="primary" />
        {v.cards.map((c, i) => <AutoStat key={c.label} label={c.label} value={`${c.prefix}${c.value}`} icon={icons[i % icons.length]} tone={(['success', 'info', 'warning'] as const)[i % 3]} />)}
      </StatGrid>
      {v.chart && (
        <div className="grid items-start gap-4 xl:grid-cols-3">
          <Panel title={v.chart.title} className="xl:col-span-2"><div className="p-4">
            {v.chart.kind === 'area' && <AreaChart data={v.chart.data} height={240} />}
            {v.chart.kind === 'grouped' && <GroupedBars labels={v.chart.labels} series={v.chart.series} />}
            {v.chart.kind === 'bars' && <BarList data={v.chart.data} />}
            {v.chart.kind === 'donut' && <DonutChart data={v.chart.data} size={170} thickness={20} centerLabel={<span className="text-xl font-bold">{v.chart.data.reduce((n, d) => n + d.value, 0).toLocaleString('en-IN')}</span>} />}
          </div></Panel>
          {v.facts.length > 0 && (
            <Panel title="At a glance">
              <ul className="grid gap-3 p-4 text-sm leading-relaxed">{v.facts.map((f) => <li key={f} className="relative pl-4 before:absolute before:left-0 before:top-[0.6em] before:size-1.5 before:rounded-full before:bg-primary/60">{f}</li>)}</ul>
            </Panel>
          )}
        </div>
      )}
    </div>
  )
}

/** "employees" for 12, "employee" for 1. */
function rowsNoun(noun: string, n: number) {
  if (n !== 1) return noun
  return noun.replace(/ies$/, 'y').replace(/(ses|xes)$/, (m) => m.slice(0, -2)).replace(/s$/, '')
}
