import type { Waiting } from '@/components/shared'
export interface Choice { value: string; label: string }

export interface LeaveRow {
  id: number
  employee: { id: number; name: string; emp_id: string; department: string | null; picture?: string | null; email?: string }
  leave_type: Choice
  concept: string
  applied_for: Choice
  from_date: string
  to_date: string
  days: string
  status: Choice
  current_approver: string | null
  waiting_on?: Waiting | null
  approvals?: string[]
  actionable: boolean
  approved_stage_count: number
  /** who approved the latest level; missing on older backends */
  approved_stage_by?: string | null
  // approved-history tab
  approved_by?: string
  approved_at?: string
  // approved-history and all-leaves tabs
  stage_name?: string
  comments?: string
  // all-leaves tab
  actioned_at?: string | null
}

export interface LeaveList {
  ok: boolean
  tab: string
  tabs: { key: string; label: string; count: number }[]
  can_view_all: boolean
  rows: LeaveRow[]
  page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
  filters: { status: Choice[]; leave_type: Choice[]; applied_for: Choice[] }
}

export interface LeaveDetail extends LeaveRow {
  reason: string
  current_level: number
  history: { action: string; timestamp: string; actor_name: string; stage_name: string; comments: string }[]
  can_review: boolean
  can_cancel: boolean
}

export interface Requester { id: number; name: string; email: string; department: string | null; role: string | null }
export interface Flow { template_name: string; steps: { level: number; approvers: string }[]; auto_approved: boolean }
export interface ApplyForm {
  me: Requester
  can_apply_on_behalf: boolean
  employees: { id: number; name: string; email: string; is_me: boolean }[]
  flow: Flow
  choices: { applied_for: Choice[]; leave_type: Choice[] }
}

export interface BalanceCell { unlimited: boolean; allocated: string | null; used: string | null; balance: string | null }
export interface BalanceRow { employee: { id: number; name: string; emp_id: string; department: string | null }; balances: Record<string, BalanceCell> }
export interface BalanceList {
  types: Choice[]
  rows: BalanceRow[]
  page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
}

export interface DashRow extends LeaveRow { applied_on: string; reason: string }
export interface Dashboard {
  today: string
  kpis: { total: number; pending: number; approved: number; on_leave_today: number }
  on_leave_today: { id: number; employee: LeaveRow['employee']; leave_type: string; to_date: string }[]
  distribution: { value: string; label: string; count: number }[]
  recent: DashRow[]
  search: { q: string; total: number; rows: DashRow[] } | null
  approvers: { enabled: boolean; total: number; rows: { name: string; subtitle: string; pending: number; approved: number; rejected: number }[] }
}

export interface ApproverRow { key: string; name: string; subtitle: string; pending: number; approved: number; rejected: number; total: number }
export interface ApproverOverview { rows: ApproverRow[]; approvers: { id: number; name: string }[] }
export interface ApproverDetail {
  title: string
  status: 'pending' | 'approved' | 'rejected'
  rows: {
    leave_id: number; employee: LeaveRow['employee']; leave_type: string; applied_for: string
    from_date: string; to_date: string; days: string; level: string
    reason?: string | null; applied_at?: string | null; acted_at?: string | null; actor_name?: string | null; comments?: string | null
  }[]
}
