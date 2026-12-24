import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ArrowLeftIcon, BriefcaseIcon, ClockIcon, MapPinIcon } from '@/components/ui/icons'
import { Skeleton } from '@/components/ui/skeleton'
import { api, ApiError } from '@/lib/api'
import { fmtDate } from '@/lib/format'
import { PublicShell, ago, type Company, type JobCard } from './PublicShell'

interface Job extends JobCard { views: number; description: string; requirements: string; responsibilities: string; benefits: string; qualifications: string }
interface Data { company: Company; job: Job; related: { slug: string; title: string; location: string; posted_on: string }[] }

const Block = ({ title, html }: { title: string; html: string }) => html ? (
  <section className="mb-6"><h2 className="mb-2 text-lg font-semibold">{title}</h2>
    <div className="text-sm leading-relaxed text-foreground/85 [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_table]:w-full [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:p-2 [&_ul]:list-disc [&_ul]:pl-5" dangerouslySetInnerHTML={{ __html: html }} /></section>) : null

export default function JobDetail() {
  const { slug } = useParams()
  const [d, setD] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [gone, setGone] = useState(false)
  useEffect(() => { api<Data>(`/api/app/public/jobs/${slug}/`).then(setD).catch((e) => { if (e instanceof ApiError && e.status === 404) setGone(true); else setError(e instanceof Error ? e.message : 'Could not load this job.') }) }, [slug])
  const j = d?.job
  return (
    <PublicShell company={d?.company ?? null}>
      <Button asChild variant="ghost" size="sm" className="mb-3"><Link to="/jobs"><ArrowLeftIcon /> All jobs</Link></Button>
      {gone && <Card className="p-8 text-center"><h1 className="text-lg font-semibold">This job is not open any more.</h1><p className="mt-1 text-sm text-muted-foreground">It may have been filled or closed.</p><Button asChild className="mt-4"><Link to="/jobs">See open jobs</Link></Button></Card>}
      {error && <Alert variant="danger" title={error} />}
      {!d && !gone && !error && <Skeleton className="h-96 w-full" />}
      {j && d && (
        <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h1 className="text-2xl font-bold tracking-tight">{j.title}</h1><p className="text-sm text-muted-foreground">{[j.department, j.designation].filter(Boolean).join(' · ')}</p></div>
              {j.featured && <Badge variant="warning">Featured</Badge>}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1"><MapPinIcon className="size-4" />{j.location}{j.remote_work ? ' · Remote OK' : ''}</span>
              <span className="inline-flex items-center gap-1"><BriefcaseIcon className="size-4" />{j.employment_type} · {j.experience_level}</span>
              <span className="inline-flex items-center gap-1"><ClockIcon className="size-4" />Posted {ago(j.posted_on)}</span>
            </div>
            <div className="my-5 border-t" />
            <Block title="About the role" html={j.description} /><Block title="Responsibilities" html={j.responsibilities} /><Block title="Requirements" html={j.requirements} />
            <Block title="Qualifications" html={j.qualifications} /><Block title="Benefits" html={j.benefits} />
            {j.skills.length > 0 && <section><h2 className="mb-2 text-lg font-semibold">Skills</h2><div className="flex flex-wrap gap-1.5">{j.skills.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}</div></section>}
          </Card>
          <div className="grid h-fit content-start gap-4 lg:sticky lg:top-4">
            <Card className="grid gap-3 p-5">
              <p className="text-lg font-semibold text-success">{j.salary}</p>
              <dl className="grid gap-1.5 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">Experience</dt><dd>{j.experience}</dd></div>
                {j.deadline && <div className="flex justify-between"><dt className="text-muted-foreground">Apply before</dt><dd>{fmtDate(j.deadline)}</dd></div>}
                <div className="flex justify-between"><dt className="text-muted-foreground">Applications</dt><dd>{j.applications}</dd></div></dl>
              <Button asChild size="lg"><Link to={`/jobs/${j.slug}/apply`}>Apply now</Link></Button>
            </Card>
            {d.related.length > 0 && <Card className="p-5"><h2 className="mb-2 font-semibold">Similar jobs</h2>
              <ul className="grid gap-2">{d.related.map((r) => <li key={r.slug}><Link to={`/jobs/${r.slug}`} className="text-sm font-medium hover:underline">{r.title}</Link><p className="text-xs text-muted-foreground">{r.location} · {ago(r.posted_on)}</p></li>)}</ul></Card>}
          </div>
        </div>)}
    </PublicShell>
  )
}
