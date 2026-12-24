import type { ComponentType } from 'react'
import {
  AlertIcon, BadgeCheckIcon, BellIcon, BriefcaseIcon, BuildingIcon, CalendarDaysIcon, CalendarPlusIcon, ClipboardCheckIcon, ClipboardIcon,
  ClipboardListIcon, GiftIcon, type IconProps, LaptopIcon, LifeBuoyIcon, ListChecksIcon, TargetIcon, UserMinusIcon, UsersIcon, WorkflowIcon,
} from '@/components/ui/icons'

type Icon = ComponentType<IconProps>
export type NoteTone = 'info' | 'success' | 'danger' | 'warning' | 'neutral'

/** What a notification is about: a short label, an icon, and a colour (green = good news, red = rejected, amber = needs you). */
export const NOTE_META: Record<string, { label: string; icon: Icon; tone: NoteTone }> = {
  leave_application: { label: 'Leave', icon: CalendarDaysIcon, tone: 'warning' },
  leave_approval: { label: 'Leave approved', icon: CalendarDaysIcon, tone: 'success' },
  leave_rejection: { label: 'Leave rejected', icon: CalendarDaysIcon, tone: 'danger' },
  resignation_submitted: { label: 'Resignation', icon: UserMinusIcon, tone: 'warning' },
  resignation_approved: { label: 'Resignation approved', icon: UserMinusIcon, tone: 'success' },
  resignation_rejected: { label: 'Resignation rejected', icon: UserMinusIcon, tone: 'danger' },
  new_employee: { label: 'New employee', icon: UsersIcon, tone: 'info' },
  interview_scheduled: { label: 'Interview', icon: CalendarPlusIcon, tone: 'info' },
  onboarding_submitted: { label: 'Onboarding', icon: ClipboardCheckIcon, tone: 'info' },
  application_submitted: { label: 'Job application', icon: BriefcaseIcon, tone: 'info' },
  form_response_submitted: { label: 'Form answer', icon: ClipboardIcon, tone: 'info' },
  dsr_submitted: { label: 'DSR', icon: ClipboardListIcon, tone: 'warning' },
  expense_submitted: { label: 'Expense', icon: ClipboardListIcon, tone: 'warning' },
  task_assigned: { label: 'Task for you', icon: TargetIcon, tone: 'warning' },
  workflow_created: { label: 'Workflow', icon: WorkflowIcon, tone: 'neutral' },
  approval_template_created: { label: 'Approvals', icon: ListChecksIcon, tone: 'neutral' },
  department_created: { label: 'Department', icon: BuildingIcon, tone: 'neutral' },
  designation_created: { label: 'Designation', icon: BadgeCheckIcon, tone: 'neutral' },
  asset_assigned: { label: 'Asset', icon: LaptopIcon, tone: 'info' },
  holiday_created: { label: 'Holiday', icon: GiftIcon, tone: 'success' },
  support_ticket_created: { label: 'Support ticket', icon: LifeBuoyIcon, tone: 'info' },
  system_alert: { label: 'Alert', icon: AlertIcon, tone: 'danger' },
  general: { label: 'Notice', icon: BellIcon, tone: 'neutral' },
}
export const noteMeta = (type?: string) => NOTE_META[type ?? ''] ?? NOTE_META.general

export const TONE_CLASS: Record<NoteTone, string> = {
  info: 'bg-info/10 text-info', success: 'bg-success/10 text-success', danger: 'bg-destructive/10 text-destructive',
  warning: 'bg-warning/15 text-warning', neutral: 'bg-secondary text-muted-foreground',
}
