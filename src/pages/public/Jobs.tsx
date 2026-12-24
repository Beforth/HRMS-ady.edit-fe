import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { BriefcaseIcon, ClockIcon, MapPinIcon, SearchIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { PublicShell, ago, type Company, type JobCard } from './PublicShell'

interface Data {
  company: Company; rows: JobCard[]; total: number; page: number; pages: number; stats: { open: number; departments: number; locations: number }
  options: { categories: { id: number; name: string }[]; employment_types: { value: string; label: string }[]; experience_levels: { value: string; label: string }[] }
}
const ANY = '__any__'
const SALARY = [['0-3', 'Up to 3 LPA'], ['3-6', '3 to 6 LPA'], ['6-10', '6 to 10 LPA'], ['10+', '10 LPA and more']]

/** The public careers page (old address /jobs/). Filters live in the address, so a filtered list can be shared. */
export default function Jobs() {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [text, setText] = useState(sp.get('keyword_search') ?? '')
  const qs = sp.toString()
  useEffect(() => { api<Data>(`/api/app/public/jobs/?${qs}`).then((r) => { setD(r); setError('') }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load the jobs.')) }, [qs])
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  useEffect(() => { if (text === (sp.get('keyword_search') ?? '')) return; const t = setTimeout(() => set('keyword_search', text.trim()), 400); return () => clearTimeout(t) }, [text]) // eslint-disable-line react-hooks/exhaustive-deps
  const select = (k: string, label: string, opts: { value: string; label: string }[]) => (
    <div className="grid gap-1.5"><label className="text-[13px] font-medium">{label}</label>
      <Select value={sp.get(k) || ANY} onValueChange={(v) => set(k, v === ANY ? '' : v)}>
        <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={ANY}>Any</SelectItem>{opts.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
      </Select></div>)
  const filtered = ['keyword_search', 'location', 'work_from_home', 'part_time', 'category', 'employment_type', 'experience_level', 'salary'].some((k) => sp.get(k))
  return (
    <PublicShell company={d?.company ?? null} wide>
      <section className="mb-8 rounded-2xl border bg-card p-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Join our <span style={{ color: d?.company.primary }}>amazing team</span></h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">Find a role that fits you. Open positions are listed below.</p>
        {d && <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-4">
          {([['Open positions', d.stats.open], ['Departments', d.stats.departments], ['Locations', d.stats.locations]] as const).map(([l, v]) => (
            <div key={l}><div className="text-2xl font-bold" style={{ color: d.company.primary }}>{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>))}
        </div>}
      </section>

      <div className="grid gap-6 xl:grid-cols-[280px_1fr]">
        <Card className="grid h-fit content-start gap-4 p-4 lg:sticky lg:top-4">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Filters</h2>{filtered && <Button size="xs" variant="ghost" onClick={() => { setText(''); setSp({}, { replace: true }) }}>Clear all</Button>}</div>
          <div className="grid gap-1.5"><label htmlFor="jb-kw" className="text-[13px] font-medium">Search</label>
            <Input id="jb-kw" leftIcon={<SearchIcon />} placeholder="Role, skill or city" value={text} onChange={(e) => setText(e.target.value)} /></div>
          <div className="grid gap-1.5"><label htmlFor="jb-loc" className="text-[13px] font-medium">Location</label>
            <Input id="jb-loc" defaultValue={sp.get('location') ?? ''} placeholder="e.g. Pune" onBlur={(e) => set('location', e.target.value.trim())} onKeyDown={(e) => { if (e.key === 'Enter') set('location', e.currentTarget.value.trim()) }} /></div>
          {d && select('category', 'Category', d.options.categories.map((c) => ({ value: String(c.id), label: c.name })))}
          {d && select('employment_type', 'Job type', d.options.employment_types)}
          {d && select('experience_level', 'Experience level', d.options.experience_levels)}
          {select('salary', 'Salary', SALARY.map(([value, label]) => ({ value, label })))}
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={sp.get('work_from_home') === 'true'} onCheckedChange={(c) => set('work_from_home', c ? 'true' : '')} />Work from home</label>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={sp.get('part_time') === 'true'} onCheckedChange={(c) => set('part_time', c ? 'true' : '')} />Part time</label>
        </Card>

        <div>
          {error && <Alert variant="danger" title={error} className="mb-3" />}
          {!d && !error && <div className="grid gap-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-36 w-full" />)}</div>}
          {d && <p className="mb-3 text-sm text-muted-foreground">{d.total} job{d.total === 1 ? '' : 's'} found</p>}
          {d && d.rows.length === 0 && <Card className="p-8"><EmptyState title="No jobs match." description={filtered ? 'Try fewer filters.' : 'Please check back soon.'} /></Card>}
          <div className="grid gap-3">
            {d?.rows.map((j) => (
              <Card key={j.slug} className="p-5 transition-shadow hover:shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link to={`/jobs/${j.slug}`} className="text-lg font-semibold hover:underline">{j.title}</Link>
                    <p className="text-sm text-muted-foreground">{[j.department, j.designation].filter(Boolean).join(' · ')}</p>
                  </div>
                  {j.featured && <Badge variant="warning">Featured</Badge>}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><MapPinIcon className="size-4" />{j.location}{j.remote_work ? ' · Remote OK' : ''}</span>
                  <span className="inline-flex items-center gap-1"><BriefcaseIcon className="size-4" />{j.employment_type} · {j.experience}</span>
                  <span className="inline-flex items-center gap-1"><ClockIcon className="size-4" />{ago(j.posted_on)}</span>
                </div>
                <p className="mt-2 text-sm font-medium text-success">{j.salary}</p>
                {j.summary && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{j.summary}</p>}
                {j.skills.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{j.skills.slice(0, 5).map((s) => <Badge key={s} variant="outline">{s}</Badge>)}{j.skills.length > 5 && <Badge variant="outline">+{j.skills.length - 5}</Badge>}</div>}
                <div className="mt-4 flex items-center justify-between border-t pt-3">
                  <span className="text-xs text-muted-foreground">{j.applications} application{j.applications === 1 ? '' : 's'}{j.deadline ? ` · apply before ${j.deadline.split('-').reverse().join('/')}` : ''}</span>
                  <span className="flex gap-2"><Button asChild size="sm" variant="outline"><Link to={`/jobs/${j.slug}`}>View details</Link></Button><Button asChild size="sm"><Link to={`/jobs/${j.slug}/apply`}>Apply now</Link></Button></span>
                </div>
              </Card>))}
          </div>
          {d && d.pages > 1 && <div className="mt-5"><Pagination page={d.page} pageCount={d.pages} onPageChange={(p) => set('page', String(p))} /></div>}
        </div>
      </div>
    </PublicShell>
  )
}
