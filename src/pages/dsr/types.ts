import type { Waiting } from '@/components/shared'
export interface Choice { value: string; label: string }

export interface DsrRow {
  id: number
  date: string
  employee: { id: number; name: string; emp_id: string }
  dsr_type: 'indoor' | 'outdoor'
  task: string
  department: string
  task_type: string
  visit_plan: string
  reason_for_visit: string
  appointment_status: string
  meeting_output: string
  start_time: string | null
  end_time: string | null
  hours_text: string
  contact_person: string
  contact_number: string
  mail_id: string
  call_for: string
  remarks: string
  next_follow_up: string | null
  status: Choice
  waiting_on?: Waiting | null
  approvals?: string[]
  rejection_reason: string
  task_detail: string
  hours: number
  can_edit: boolean
  can_approve: boolean
  can_delete: boolean
}

export interface ExpenseRow {
  id: number
  date: string
  employee: { id: number; name: string; emp_id: string }
  tour_destination: string
  description: string
  company_name: string
  amounts: Record<string, number>
  total: number
  status: Choice
  current_level: number
  waiting_on?: Waiting | null
  approvals?: string[]
  rejection_reason: string
  can_approve: boolean
  can_delete: boolean
}

export interface DsrHistory {
  tab: 'indoor' | 'outdoor' | 'expense'
  amount_fields?: { key: string; label: string }[]
  tabs: { key: string; label: string; count: number }[]
  can_view_all: boolean
  can_bulk: boolean
  rows: (DsrRow | ExpenseRow)[]
  page: { number: number; num_pages: number; total: number; per_page: number; per_page_choices: number[] }
  filters: { status: Choice[]; employees: { id: number; name: string }[] }
}

export interface PendingItem {
  id: number
  dsr_type: 'indoor' | 'outdoor'
  date: string
  employee: { id: number; name: string; emp_id: string }
  detail: string
  current_level: number
  waiting_on?: Waiting | null
  approvals?: string[]
  start_time: string | null
  end_time: string | null
  hours: number
  hours_text: string
}
export type PendingRow =
  | ({ kind: 'dsr' } & PendingItem)
  | { kind: 'expense'; id: number; date: string; employee: PendingItem['employee']; detail: string; amount: number; current_level: number; waiting_on?: Waiting | null }
  | { kind: 'group'; ids: number[]; count: number; date: string; employee: PendingItem['employee']; reports: PendingItem[]; types: string[]; levels: number[]; total_hours_text: string }

export interface DsrPending {
  items: PendingRow[]
  can_bulk: boolean
  total_dsrs: number
  total_waiting: number
  tabs: DsrHistory['tabs']
  page: DsrHistory['page']
}

export interface LogForm {
  access: { indoor: boolean; outdoor: boolean; assign: boolean; expense: boolean }
  expense: { amount_fields: { key: string; label: string }[] }
  today: string
  me: { id: number; name: string } | null
  employees: { id: number; name: string }[]
  window: { start: string; end: string }
  indoor: { departments: string[]; task_types: Record<string, string[]> }
  outdoor: {
    departments: string[]; task_types: Record<string, string[]>
    visit_plan: string[]; reason_for_visit: string[]; appointment_status: string[]; visit_status: string[]
  }
}

export interface DsrDetail {
  id: number; dsr_type: string; dsr_type_display: string; employee_name: string; emp_id: string; department: string
  designation: string; date: string; task_detail: string; hours: string; status: string; status_display: string
  waiting_on?: Waiting | null
  approvals?: string[]
  current_level: number; current_approver: string | null; approved_by: string | null; approved_at: string | null
  rejection_reason: string | null; has_calling_details: boolean
  contact_person: string | null; contact_number: string | null; mail_id: string | null; call_for: string | null
  remarks: string | null; next_follow_up: string | null; client_name: string | null; location: string | null
  purpose_of_visit: string | null
  history: { action: string; actor_name: string; stage_name: string; status_before: string; status_after: string; comments: string; created_at: string }[]
}

export interface TrackerCell {
  date: string
  state: 'submitted' | 'missed' | 'future' | 'holiday' | 'weekly_off' | 'leave'
  count: number
  hours: number | null
  worked_off_day?: string | null
  off_name?: string | null
}
export interface Tracker {
  view_mode: 'daily' | 'weekly' | 'monthly' | 'range'
  anchor: string; start: string; end: string; today: string
  days: string[]
  prev_anchor: string | null; next_anchor: string | null
  range_clamped: boolean; max_range_days: number
  rows: {
    employee: { id: number; name: string; emp_id: string; department: string }
    cells: TrackerCell[]
    days_submitted: number; total_reports: number; days_missed: number
  }[]
  departments: { id: number; name: string }[]
  total_employees: number; submitted_people: number; not_submitted_people: number
  can_view_all_dsr: boolean
}
export interface TrackerLog {
  employee: { id: number; name: string; emp_id: string; department: string }
  dsr_type: 'indoor' | 'outdoor'
  counts: { indoor: number; outdoor: number }
  rows: DsrRow[]
  truncated: boolean
  max_rows: number
}
