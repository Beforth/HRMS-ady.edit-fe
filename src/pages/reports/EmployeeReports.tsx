import { AutoStat } from '@/components/shared'
import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { BarChart, DonutChart } from '@/components/ui/charts'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { BarList, ChartCard, GroupedBars, type Point } from './charts'

interface Data {
  totals: { total: number; active: number; inactive: number }
  departments: Point[]; designations: Point[]
  growth: { labels: string[]; hires: number[]; exits: number[] }
  tabs: {
    workforce: { gender: Point[]; ages: Point[]; tenure: Point[]; by_company: Point[]; by_plant: Point[]; active: number; on_notice: number }
    attendance: { labels: string[]; series: Record<'present' | 'half' | 'absent' | 'late', number[]>; rate_label: string; avg_hours_label: string; late_this_month: number; late_by_dept: Point[] }
    leave: { by_type: Point[]; trend: Point[]; pending_total: number; pending_by_approver: Point[]; days_this_year: number }
    hiring: { stages: Point[]; by_opening: Point[]; trend: Point[]; total: number; in_progress: number; hired: number }
  }
}
const TABS = [{ value: 'overview', label: 'Overview' }, { value: 'workforce', label: 'Workforce' }, { value: 'attendance', label: 'Attendance' }, { value: 'leave', label: 'Leave' }, { value: 'hiring', label: 'Hiring' }]
const none = (p: Point[]) => p.length === 0 || p.every((x) => !x.value)
const Kpi = ({ label, value }: { label: string; value: React.ReactNode }) => <AutoStat label={label} value={value} />
const Bars = ({ data }: { data: Point[] }) => <BarChart data={data} className="text-primary" />
const Donut = ({ data }: { data: Point[] }) => <DonutChart data={data} />

export default function EmployeeReports() {
  const [d, setD] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState(() => (TABS.some((t) => t.value === location.hash.slice(1)) ? location.hash.slice(1) : 'overview'))
  useEffect(() => { api<Data>('/api/app/reports/employee-reports/').then(setD).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])
  const pick = (v: string) => { setTab(v); history.replaceState(null, '', `#${v}`) }
  const t = d?.tabs
  return (
    <>
      <PageHeader title="Employee Reports" description="Headcount, hiring, attendance and leave at a glance." />
      <div className="mb-4"><Segmented value={tab} onValueChange={pick} options={TABS} /></div>
      {error && <Alert variant="danger" title={error} />}
      {!d && !error && <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}
      {d && t && tab === 'overview' && <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3"><Kpi label="Total Employees" value={d.totals.total} /><Kpi label="Active Employees" value={d.totals.active} /><Kpi label="Inactive Employees" value={d.totals.inactive} /></div>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard title="Headcount by Department" empty={none(d.departments)}><BarList data={d.departments} /></ChartCard>
          <ChartCard title="Headcount by Designation" empty={none(d.designations)}><BarList data={d.designations} /></ChartCard>
        </div>
        <ChartCard title="New Hires vs Exits (Last 12 Months)" empty={!d.growth.hires.some(Boolean) && !d.growth.exits.some(Boolean)}>
          <GroupedBars labels={d.growth.labels} series={[{ name: 'Hires', values: d.growth.hires }, { name: 'Exits', values: d.growth.exits }]} />
        </ChartCard>
      </div>}
      {d && t && tab === 'workforce' && <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2"><Kpi label="Active employees" value={t.workforce.active} /><Kpi label="Serving notice period" value={t.workforce.on_notice} /></div>
        <div className="grid gap-4 xl:grid-cols-3">
          <ChartCard title="Gender" empty={none(t.workforce.gender)}><Donut data={t.workforce.gender} /></ChartCard>
          <ChartCard title="Age groups" empty={none(t.workforce.ages)}><Bars data={t.workforce.ages} /></ChartCard>
          <ChartCard title="Years with the company" empty={none(t.workforce.tenure)}><Bars data={t.workforce.tenure} /></ChartCard>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard title="By company" empty={none(t.workforce.by_company)}><BarList data={t.workforce.by_company} /></ChartCard>
          <ChartCard title="By plant" empty={none(t.workforce.by_plant)}><BarList data={t.workforce.by_plant} /></ChartCard>
        </div>
      </div>}
      {d && t && tab === 'attendance' && <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3"><Kpi label="Attendance this month" value={t.attendance.rate_label} /><Kpi label="Avg. hours per day" value={t.attendance.avg_hours_label} /><Kpi label="Late arrivals this month" value={t.attendance.late_this_month} /></div>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard title="Attendance by month (days)" empty={!['present', 'half', 'absent'].some((k) => t.attendance.series[k as 'present'].some(Boolean))}>
            <GroupedBars labels={t.attendance.labels} series={[{ name: 'Present', values: t.attendance.series.present }, { name: 'Half day', values: t.attendance.series.half }, { name: 'Absent', values: t.attendance.series.absent }]} />
          </ChartCard>
          <ChartCard title="Late arrivals by month" empty={!t.attendance.series.late.some(Boolean)}><Bars data={t.attendance.labels.map((l, i) => ({ label: l, value: t.attendance.series.late[i] }))} /></ChartCard>
        </div>
        <ChartCard title="Late arrivals by department (last 30 days)" empty={none(t.attendance.late_by_dept)}><BarList data={t.attendance.late_by_dept} /></ChartCard>
      </div>}
      {d && t && tab === 'leave' && <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2"><Kpi label="Leave days taken this year" value={t.leave.days_this_year} /><Kpi label="Requests waiting for approval" value={t.leave.pending_total} /></div>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard title="Days taken by leave type (this year)" empty={none(t.leave.by_type)}><Donut data={t.leave.by_type} /></ChartCard>
          <ChartCard title="Leave days by month" empty={none(t.leave.trend)}><Bars data={t.leave.trend} /></ChartCard>
        </div>
        <ChartCard title="Waiting for approval, by approver" empty={none(t.leave.pending_by_approver)}><BarList data={t.leave.pending_by_approver} /></ChartCard>
      </div>}
      {d && t && tab === 'hiring' && <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3"><Kpi label="Total applicants" value={t.hiring.total} /><Kpi label="Still in the process" value={t.hiring.in_progress} /><Kpi label="Hired" value={t.hiring.hired} /></div>
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartCard title="Applicants by stage" empty={none(t.hiring.stages)}><BarList data={t.hiring.stages} /></ChartCard>
          <ChartCard title="Applicants per job opening" empty={none(t.hiring.by_opening)}><BarList data={t.hiring.by_opening} /></ChartCard>
        </div>
        <ChartCard title="Applications per month" empty={none(t.hiring.trend)}><Bars data={t.hiring.trend} /></ChartCard>
      </div>}
    </>
  )
}
