import { AutoStat } from '@/components/shared'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { fmtDate } from '@/lib/format'

interface Summary {
  start_date: string; end_date: string; total_records: number; present_records: number; absent_records: number; late_records: number; attendance_percentage: number
  employees: { id: number; name: string; present_days: number; total_days: number; percentage: number }[]
  departments: { name: string; total_employees: number; present_count: number; absent_count: number }[]
  weekly: { day_name: string; date: string; present_count: number; absent_count: number }[]
}
const tone = (p: number) => (p >= 90 ? 'success' : p >= 75 ? 'warning' : 'danger')

function Stat({ label, value, note }: { label: string; value: number; note?: string }) {
  return <AutoStat label={label} value={value} hint={note} />
}
function Panel({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <Card className="p-0">
      <h2 className="border-b px-4 py-3 text-sm font-semibold">{title}</h2>
      {children.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">{empty}</p> : <ul className="divide-y">{children}</ul>}
    </Card>
  )
}
const Row = ({ title, sub, right }: { title: string; sub: string; right: React.ReactNode }) => (
  <li className="flex items-center justify-between gap-3 px-4 py-2.5"><div><div className="text-sm font-medium">{title}</div><div className="text-xs text-muted-foreground">{sub}</div></div><div className="flex gap-1.5">{right}</div></li>
)

export default function AttendanceSummary() {
  const [d, setD] = useState<Summary | null>(null)
  const [error, setError] = useState('')
  const [all, setAll] = useState(false)
  useEffect(() => { api<Summary>('/api/app/attendance/summary/').then(setD).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])
  const emps = d ? (all ? d.employees : d.employees.slice(0, 5)) : []
  return (
    <>
      <PageHeader title="Attendance Summary" description={d ? `${fmtDate(d.start_date)} to ${fmtDate(d.end_date)} (last 30 days)` : undefined} />
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      {!d && !error && <Skeleton className="h-64 w-full" />}
      {d && (
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Total records" value={d.total_records} />
            <Stat label="Present" value={d.present_records} note={`${d.attendance_percentage}% rate`} />
            <Stat label="Absent" value={d.absent_records} />
            <Stat label="Late" value={d.late_records} />
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <Panel title="Employees by attendance" empty="No attendance data">
              {emps.map((e) => <Row key={e.id} title={e.name} sub={`${e.present_days}/${e.total_days} days`} right={<Badge variant={tone(e.percentage)}>{e.percentage}%</Badge>} />)}
            </Panel>
            <Panel title="Departments" empty="No department data">
              {d.departments.map((x) => <Row key={x.name} title={x.name} sub={`${x.total_employees} employees`} right={<><Badge variant="success">{x.present_count} present</Badge><Badge variant="danger">{x.absent_count} absent</Badge></>} />)}
            </Panel>
            <Panel title="This week" empty="No trend data">
              {d.weekly.map((x) => <Row key={x.date} title={x.day_name} sub={fmtDate(x.date).slice(0, 5)} right={<><Badge variant="success">{x.present_count}</Badge><Badge variant="danger">{x.absent_count}</Badge></>} />)}
            </Panel>
          </div>
          <div className="flex gap-2">
            {d.employees.length > 5 && <Button variant="outline" onClick={() => setAll(!all)}>{all ? 'Show top 5' : `Show all ${d.employees.length} employees`}</Button>}
            <Button variant="ghost" asChild><Link to="/attendance/records">View all records</Link></Button>
          </div>
        </div>
      )}
    </>
  )
}
