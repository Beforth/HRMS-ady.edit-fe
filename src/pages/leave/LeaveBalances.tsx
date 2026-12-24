import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/app-shell'
import { Segmented } from '@/components/ui/segmented'
import ApproverOverview from './ApproverOverview'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import ImportDialog from '@/components/ImportDialog'
import { toast } from '@/components/ui/toast'
import { CalendarIcon, DownloadIcon, SearchIcon, UploadIcon } from '@/components/ui/icons'
import { useAuth } from '@/auth/AuthProvider'
import { api, download } from '@/lib/api'
import type { BalanceCell, BalanceList } from './types'

const num = (v: string | null) => (v === null ? '' : Number(v).toFixed(1))

function Cell({ c }: { c: BalanceCell }) {
  if (c.unlimited) {
    return <span className="text-muted-foreground">Unlimited{c.used && Number(c.used) ? ` (${Math.round(Number(c.used))} used)` : ''}</span>
  }
  const negative = Number(c.balance) < 0
  return (
    <>
      <span className={negative ? 'font-semibold text-destructive' : 'font-semibold'}>{num(c.balance)}</span>
      <span className="text-muted-foreground"> / {num(c.allocated)}</span>
    </>
  )
}

function BalancesTab() {
  const [sp, setSp] = useSearchParams()
  const [data, setData] = useState<BalanceList | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(sp.get('q') ?? '')
  const latest = useRef(0)

  const query = sp.toString()
  const load = useCallback(() => {
    const id = ++latest.current
    setLoading(true)
    api<BalanceList>(`/api/app/leave/balances/?${query}`)
      .then((r) => { if (id === latest.current) { setData(r); setError('') } })
      .catch((e) => { if (id === latest.current) setError(e instanceof Error ? e.message : 'Could not load leave balances.') })
      .finally(() => { if (id === latest.current) setLoading(false) })
  }, [query])
  useEffect(load, [load])

  const set = (changes: Record<string, string>, keepPage = false) => {
    const next = new URLSearchParams(sp)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!keepPage) next.delete('page')
    setSp(next, { replace: true })
  }
  useEffect(() => {
    if (search === (sp.get('q') ?? '')) return
    const t = setTimeout(() => set({ q: search }), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  return (
    <>
      <Card className="mb-4 p-4">
        <Input leftIcon={<SearchIcon />} aria-label="Search" placeholder="Search by name, employee ID, or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </Card>
      {error && <Alert variant="danger" title={error} className="mb-3" />}
      <Card className="overflow-hidden p-0">
        {loading && !data ? (
          <div className="grid gap-2 p-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
        ) : data && data.rows.length === 0 ? (
          <div className="p-6"><EmptyState icon={<CalendarIcon />} title={sp.get('q') ? 'No employees match your search.' : 'No employees found.'} /></div>
        ) : data ? (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  {data.types.map((t) => <TableHead key={t.value} className="text-right">{t.label}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.employee.id}>
                    <TableCell>
                      <div className="font-medium">{r.employee.name}</div>
                      <div className="text-xs text-muted-foreground">{r.employee.emp_id}</div>
                    </TableCell>
                    {data.types.map((t) => <TableCell key={t.value} className="text-right"><Cell c={r.balances[t.value]} /></TableCell>)}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                <span>Rows per page</span>
                <Select value={String(data.page.per_page)} onValueChange={(v) => set({ per_page: v })}>
                  <SelectTrigger aria-label="Rows per page" className="h-8 w-20"><SelectValue /></SelectTrigger>
                  <SelectContent>{data.page.per_page_choices.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                </Select>
                <span>{data.page.total} total</span>
              </div>
              {data.page.num_pages > 1 && (
                <Pagination page={data.page.number} pageCount={data.page.num_pages} onPageChange={(p) => set({ page: String(p) }, true)} />
              )}
            </div>
          </div>
        ) : null}
      </Card>
    </>
  )
}

export default function LeaveBalances() {
  const [sp, setSp] = useSearchParams()
  const view = sp.get('view') === 'approver_overview' ? 'approver_overview' : 'balances'
  const { can } = useAuth()
  const [importing, setImporting] = useState(false)
  const [reload, setReload] = useState(0)
  const exportFile = () => download('/leave/balances/export/', new URLSearchParams({ format: 'excel', q: sp.get('q') ?? '' }), 'Leave balances.xlsx').catch((e) => toast.error(e instanceof Error ? e.message : 'Export failed.'))
  return (
    <>
      <PageHeader title="Leaves & Balances" description={view === 'balances' ? 'View employee leave balances.' : 'Leave counts per approver.'}
        actions={view === 'balances' ? <>
          {can('leave.balances_edit') && <Button size="sm" variant="outline" onClick={() => setImporting(true)}><UploadIcon /> Import</Button>}
          {can('leave.balances_view') && <Button size="sm" variant="outline" onClick={() => void exportFile()}><DownloadIcon /> Export</Button>}
        </> : undefined} />
      <div className="mb-4">
        <Segmented
          value={view}
          onValueChange={(v) => setSp(v === 'balances' ? {} : { view: v })}
          options={[{ value: 'balances', label: 'Balances' }, { value: 'approver_overview', label: 'Approver Overview' }]}
        />
      </div>
      {view === 'balances' ? <BalancesTab key={reload} /> : <ApproverOverview />}
      {importing && <ImportDialog kind="leave-balances" onClose={(done) => { setImporting(false); if (done) setReload((n) => n + 1) }} />}
    </>
  )
}
