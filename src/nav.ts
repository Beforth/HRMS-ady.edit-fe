import type { ComponentType } from 'react'
import type { Me } from '@/auth/AuthProvider'
import {
  BadgeCheckIcon, BarChartHorizontalIcon, BriefcaseIcon, BuildingIcon, CalendarCheckIcon, CalendarDaysIcon, CalendarPlusIcon, ChartAreaIcon, CheckSquareIcon,
  ClipboardCheckIcon, ClipboardIcon, ClipboardListIcon, ClockIcon, CoffeeIcon, CpuIcon, FilePlusIcon, FileTextIcon, FingerprintIcon, GaugeIcon, GiftIcon,
  GitBranchIcon, GlobeIcon, HashIcon, HistoryIcon, HourglassIcon, IdCardIcon, KeyIcon, LaptopIcon, LayersIcon, LayoutGridIcon, LifeBuoyIcon, ListChecksIcon,
  MapPinIcon, NetworkIcon, PieChartIcon, ScaleIcon, ServerIcon, SettingsIcon, ShieldCheckIcon, ShieldIcon, TargetIcon, UserCircleIcon, UserCogIcon,
  UserMinusIcon, UsersIcon, WifiIcon, WorkflowIcon,
} from '@/components/ui/icons'

/**
 * The sidebar, ported from the classic Django sidebar (templates/base_rbac.html#sidebar-nav).
 * `any` = the user needs at least one of these permission codes (superusers always pass).
 * `superOnly` = superusers only. `forms` = superuser or someone assigned to a form.
 * No `any`/`superOnly`/`forms` = everyone.
 * `href` is the classic Django page; once a page is rebuilt in React, change it to its `/app/...` path.
 * The classic sidebar also showed some links to admin/HR *role types* whose pages then refused them;
 * here only real permissions decide, which is what the server enforces anyway.
 */
/** One place for the permission each React page needs. The sidebar, the route guard and the buttons all read this,
 *  and each code matches what the server checks (see docs/SPA_API.md in the Django repo). */
export const PERM = {
  leaveList: ['leave.view'],
  leaveDashboard: ['leave.dashboard'],
  leaveApply: ['leave.create'],
  leaveBalances: ['leave.balances_view'],
  dsrLog: ['dsr.indoor_create', 'dsr.outdoor_create', 'dsr.assign_task', 'expense_report.create'],
  employees: ['employee.view'],
  employeeCreate: ['employee.create'],
  employeeEdit: ['employee.edit'],
  employeeDelete: ['employee.delete'],
  departments: ['org.view_departments'],
  departmentManage: ['org.manage_departments'],
  designations: ['org.view_designations'],
  peopleMapping: ['employee.people_mapping'],
  attendanceRecords: ['attendance.view', 'attendance.view_all'],
  attendanceAll: ['attendance.view_all'],
  resignations: ['resignation.view', 'resignation.view_all', 'resignation.approve', 'resignation.reject', 'resignation.manage_handover'],
  resignationSubmit: ['resignation.submit'],
  recruitment: ['recruitment.view'],
  holidays: ['holiday.view'],
  servers: ['server.view', 'server.manage', 'server.assign_access'],
  intranet: ['intranet.view', 'intranet.manage'],
  geofence: ['settings.geofencing'],
  wifi: ['settings.wifi_networks'],
  reports: ['reports.employee', 'reports.dsr', 'reports.attendance', 'reports.expense', 'reports.leave', 'reports.hiring', 'reports.people', 'reports.audit'],
  onboarding: ['onboarding.view'],
  policies: ['onboarding_policy.view', 'onboarding_policy.create', 'onboarding_policy.edit', 'onboarding_policy.delete'],
  checkInOut: ['attendance.checkin', 'attendance.mark'],
  dsrTracker: ['dsr.view_submissions'],
  dsrHistory: ['dsr.indoor_view', 'dsr.outdoor_view', 'dsr.view_all', 'expense_report.view', 'expense_report.view_all'],
} as const

export interface NavLeaf {
  label: string
  href: string
  any?: string[]
  superOnly?: boolean
  forms?: boolean
}
export interface NavGroup {
  key: string
  label: string
  items: NavLeaf[]
}

export const NAV: NavGroup[] = [
  {
    key: 'employees',
    label: 'Employees',
    items: [
      { label: 'All Employees', href: '/app/employees', any: [...PERM.employees] },
      { label: 'Departments', href: '/app/departments', any: [...PERM.departments] },
      { label: 'Designations', href: '/app/designations', any: [...PERM.designations] },
      { label: 'People Mapping', href: '/app/people-mapping', any: [...PERM.peopleMapping] },
      { label: 'Assets', href: '/app/assets', any: ['asset.view'] },
    ],
  },
  {
    key: 'lifecycle',
    label: 'Joining & Leaving',
    items: [
      { label: 'Onboarding Submissions', href: '/app/onboarding/submissions', any: [...PERM.onboarding] },
      {
        label: 'Onboarding Policies',
        href: '/app/onboarding/policies',
        any: [...PERM.policies],
      },
      { label: 'Job Openings', href: '/app/recruitment/openings', any: [...PERM.recruitment] },
      { label: 'Applicants', href: '/app/recruitment/applicants', any: [...PERM.recruitment] },
      { label: 'My Resignations', href: '/app/resignations', any: [...PERM.resignations] },
      { label: 'Submit Resignation', href: '/app/resignations/submit', any: [...PERM.resignationSubmit] },
    ],
  },
  {
    key: 'time',
    label: 'Attendance & Leave',
    items: [
      { label: 'Check In/Out', href: '/app/attendance/check-in-out', any: [...PERM.checkInOut] },
      { label: 'Attendance Records', href: '/app/attendance/records', any: [...PERM.attendanceRecords] },
      { label: 'Web Portal Records', href: '/app/attendance/web-records', any: [...PERM.attendanceRecords] },
      { label: 'Bulk Mark Attendance', href: '/app/attendance/bulk-mark', any: [...PERM.attendanceAll] },
      { label: 'Attendance Summary', href: '/app/attendance/summary', any: [...PERM.attendanceAll] },
      { label: 'Leave Dashboard', href: '/app/leave/dashboard', any: [...PERM.leaveDashboard] },
      { label: 'Leave Requests', href: '/app/leave', any: [...PERM.leaveList] },
      { label: 'Apply for Leave', href: '/app/leave/apply', any: [...PERM.leaveApply] },
      { label: 'Leaves & Balances', href: '/app/leave/balances', any: [...PERM.leaveBalances] },
      { label: 'Holiday Years', href: '/app/holidays/years', any: [...PERM.holidays] },
      { label: 'Weekly Offs', href: '/app/holidays/weekly-offs', any: [...PERM.holidays] },
      { label: 'Holiday List', href: '/app/holidays', any: [...PERM.holidays] },
    ],
  },
  {
    key: 'work',
    label: 'Work & Approvals',
    items: [
      { label: 'Log DSR', href: '/app/dsr/log', any: [...PERM.dsrLog] },
      { label: 'View DSR History', href: '/app/dsr/history', any: [...PERM.dsrHistory] },
      { label: 'DSR Submission Tracker', href: '/app/dsr/tracker', any: [...PERM.dsrTracker] },
      { label: 'Forms', href: '/app/forms', forms: true },
      { label: 'Workflows', href: '/app/workflows', superOnly: true },
      {
        label: 'Approval Template Builder',
        href: '/app/approvals/templates',
        any: ['workflow.approval_template_builder', 'workflow.approval_template_edit'],
      },
      {
        label: 'Approval Template Mapping',
        href: '/app/approvals/mapping',
        any: ['workflow.approval_template_builder', 'workflow.approval_template_edit'],
      },
      {
        label: 'Mapped Approval Routes',
        href: '/app/approvals/mapped',
        any: ['workflow.approval_template_builder', 'workflow.approval_template_edit'],
      },
    ],
  },
  {
    key: 'admin',
    label: 'Admin',
    items: [
      { label: 'Settings', href: '/app/settings', any: ['settings.view', ...PERM.geofence, ...PERM.wifi, 'settings.manage_templates', 'settings.manage_email', 'leave.settings'] },
      { label: 'Geofencing', href: '/app/settings/geofence', any: [...PERM.geofence] },
      { label: 'WiFi Access', href: '/app/settings/wifi', any: [...PERM.wifi] },
      { label: 'Intranet App', href: '/app/intranet-apps', any: [...PERM.intranet] },
      { label: 'Servers', href: '/app/servers', any: [...PERM.servers] },
      { label: 'Role Definitions', href: '/app/rbac/roles', superOnly: true },
      { label: 'User Roles', href: '/app/rbac/users', superOnly: true },
      { label: 'Permissions', href: '/app/rbac/permissions', superOnly: true },
      { label: 'Pending Requests', href: '/app/rbac/pending', any: ['rbac.approve_assignments'] },
      { label: 'Numbering Series', href: '/app/numbering-series', superOnly: true },
      { label: 'Audit Logs', href: '/app/logs/audit', superOnly: true },
      { label: 'Attendance Logs', href: '/app/logs/machine', superOnly: true },
    ],
  },
]

/** Single links that sit outside a group (Reports and Support & Tickets). */
export const REPORTS: NavLeaf = {
  label: 'Reports',
  href: '/app/reports',
  any: [...PERM.reports],
}
export const SUPPORT: NavLeaf = { label: 'Support & Tickets', href: '/app/tickets' }

export function canSee(item: NavLeaf, user: Me): boolean {
  if (item.superOnly) return user.is_superuser
  if (item.forms) return user.is_superuser || user.has_form_access
  if (item.any) return user.is_superuser || item.any.some((c) => user.permissions.includes(c))
  return true
}

/** Groups with only the links this user may see; groups left empty are dropped. */
export function visibleGroups(user: Me): NavGroup[] {
  // Only pages already rebuilt in React (`/app/...`) are listed, so nothing in this app leads to the old site.
  return NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.href.startsWith('/app/') && canSee(i, user)) })).filter((g) => g.items.length)
}

export type IconType = ComponentType<{ className?: string }>

/** One icon per page, found by its link. Used by the sidebar, the page headings and the header search. */
export const NAV_ICONS: Record<string, IconType> = {
  '/app/employees': UsersIcon, '/app/departments': BuildingIcon, '/app/designations': BadgeCheckIcon, '/app/people-mapping': NetworkIcon, '/app/assets': LaptopIcon,
  '/app/onboarding/submissions': ClipboardCheckIcon, '/app/onboarding/policies': FileTextIcon, '/app/recruitment/openings': BriefcaseIcon, '/app/recruitment/applicants': IdCardIcon,
  '/app/resignations': UserMinusIcon, '/app/resignations/submit': FilePlusIcon,
  '/app/attendance/check-in-out': FingerprintIcon, '/app/attendance/records': ClockIcon, '/app/attendance/web-records': GlobeIcon, '/app/attendance/bulk-mark': CheckSquareIcon,
  '/app/attendance/summary': ChartAreaIcon, '/app/leave/dashboard': GaugeIcon, '/app/leave': CalendarDaysIcon, '/app/leave/apply': CalendarPlusIcon, '/app/leave/balances': ScaleIcon,
  '/app/holidays/years': CalendarCheckIcon, '/app/holidays/weekly-offs': CoffeeIcon, '/app/holidays': GiftIcon,
  '/app/dsr/log': ClipboardListIcon, '/app/dsr/history': HistoryIcon, '/app/dsr/tracker': TargetIcon, '/app/forms': ClipboardIcon, '/app/workflows': WorkflowIcon,
  '/app/approvals/templates': ListChecksIcon, '/app/approvals/mapping': GitBranchIcon, '/app/approvals/mapped': LayersIcon,
  '/app/settings': SettingsIcon, '/app/settings/geofence': MapPinIcon, '/app/settings/wifi': WifiIcon, '/app/intranet-apps': LayoutGridIcon, '/app/servers': ServerIcon,
  '/app/rbac/roles': ShieldIcon, '/app/rbac/users': UserCogIcon, '/app/rbac/permissions': KeyIcon, '/app/rbac/pending': HourglassIcon, '/app/numbering-series': HashIcon,
  '/app/logs/audit': ShieldCheckIcon, '/app/logs/machine': CpuIcon, '/app/reports': PieChartIcon, '/app/tickets': LifeBuoyIcon, '/app/profile': UserCircleIcon,
  '/app/leave/settings': SettingsIcon, '/app/settings/email-templates': FileTextIcon, '/app/dsr': BarChartHorizontalIcon,
}

/** Colour of each menu section (icon tile on page headings, icon in the sidebar). Whole class names so Tailwind keeps them. */
export const SECTION_TONES: Record<string, { tile: string; text: string }> = {
  employees: { tile: 'bg-primary-soft text-primary', text: 'text-primary' },
  lifecycle: { tile: 'bg-violet-500/15 text-violet-600 dark:text-violet-300', text: 'text-violet-600 dark:text-violet-300' },
  time: { tile: 'bg-success/10 text-success', text: 'text-success' },
  work: { tile: 'bg-warning/15 text-warning', text: 'text-warning' },
  admin: { tile: 'bg-info/10 text-info', text: 'text-info' },
  reports: { tile: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300', text: 'text-cyan-600 dark:text-cyan-300' },
  other: { tile: 'bg-pink-500/15 text-pink-600 dark:text-pink-300', text: 'text-pink-600 dark:text-pink-300' },
}

/** The menu entry for a browser path such as `/leave/apply` or `/employees/5/edit`: the longest sidebar link that is a prefix of it. */
export function sectionForPath(pathname: string): { icon: IconType | undefined; tone: { tile: string; text: string } } {
  let best: { href: string; section: string } | undefined
  const consider = (href: string, section: string) => {
    const h = href.slice(4)
    if ((pathname === h || pathname.startsWith(h + '/')) && (!best || href.length > best.href.length)) best = { href, section }
  }
  NAV.forEach((g) => g.items.forEach((i) => consider(i.href, g.key)))
  consider(REPORTS.href, 'reports'); consider(SUPPORT.href, 'other'); consider('/app/profile', 'other')
  Object.keys(NAV_ICONS).forEach((h) => { if (!best || (h.length > best.href.length && (pathname === h.slice(4) || pathname.startsWith(h.slice(4) + '/')))) best = { href: h, section: best?.section ?? 'other' } })
  const found = best as { href: string; section: string } | undefined
  return { icon: found ? NAV_ICONS[found.href] : undefined, tone: SECTION_TONES[found?.section ?? 'other']! }
}

/** Browser tab title for a path such as `/employees/5/edit`: the longest sidebar link that is a prefix of it, e.g. "Employees". */
export function titleForPath(pathname: string): string {
  let best: NavLeaf | undefined
  const items = [...NAV.flatMap((g) => g.items), REPORTS, SUPPORT, { label: 'My profile', href: '/app/profile' }]
  for (const i of items) {
    const h = i.href.slice(4)
    if ((pathname === h || pathname.startsWith(h + '/')) && (!best || i.href.length > best.href.length)) best = i
  }
  return best ? best.label : pathname === '/' ? 'Home' : ''
}

export interface Crumb { label: string; to?: string }
const nice = (seg: string) => seg.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()).replace(/\b(dsr|hr|wifi)\b/gi, (w) => (w.toLowerCase() === 'wifi' ? 'WiFi' : w.toUpperCase()))

/**
 * Breadcrumbs for a browser path such as `/employees/5/edit` -> Employees > All Employees > Edit.
 * The first two come from the sidebar (group, then page); what is left of the path is turned into words:
 * ids are dropped, `new` / `edit` become "New" / "Edit", a bare record id becomes "Details".
 * Fewer than two crumbs (Home, Reports, Support) means no trail.
 */
export function breadcrumbsForPath(pathname: string): Crumb[] {
  if (pathname === '/') return []
  const entries: { leaf: NavLeaf; group?: string }[] = [
    ...NAV.flatMap((g) => g.items.map((leaf) => ({ leaf, group: g.label }))),
    { leaf: REPORTS }, { leaf: SUPPORT }, { leaf: { label: 'My profile', href: '/app/profile' } },
  ]
  let best: { leaf: NavLeaf; group?: string } | undefined
  for (const e of entries) {
    const h = e.leaf.href.slice(4)
    if ((pathname === h || pathname.startsWith(h + '/')) && (!best || e.leaf.href.length > best.leaf.href.length)) best = e
  }
  const segs = pathname.split('/').filter(Boolean)
  const base = best ? best.leaf.href.slice(4).split('/').filter(Boolean).length : 0
  const rest = segs.slice(base)
  const isId = (x: string) => /^\d+$/.test(x) || /^[0-9a-f-]{20,}$/i.test(x)
  const words = rest.filter((x) => !isId(x)).map(nice)
  if (rest.length && isId(rest[rest.length - 1]!)) words.push('Details')
  const trail: Crumb[] = []
  if (best) {
    if (best.group && best.group !== best.leaf.label) trail.push({ label: best.group })
    trail.push({ label: best.leaf.label, to: words.length ? best.leaf.href.slice(4) : undefined })
  } else if (segs[0]) {
    trail.push({ label: nice(segs[0]), to: segs.length > 1 ? '/' + segs[0] : undefined })
    words.splice(0, words.length, ...rest.slice(1).filter((x) => !isId(x)).map(nice), ...(isId(rest[rest.length - 1]!) && rest.length > 1 ? ['Details'] : []))
  }
  words.forEach((w) => trail.push({ label: w }))
  return trail.length > 1 ? trail : []
}

/** Which "new things" counter (from /api/app/notifications/ menu_counts) belongs on each sidebar link. */
export const MENU_KEY: Record<string, string> = {
  '/app/employees': 'employees', '/app/departments': 'departments', '/app/designations': 'designations', '/app/assets': 'assets',
  '/app/onboarding/submissions': 'onboarding_submissions', '/app/recruitment/applicants': 'recruitment_applicants', '/app/resignations': 'resignation_all',
  '/app/leave': 'leave_requests', '/app/holidays': 'holidays_list', '/app/dsr/history': 'daily_service_reports', '/app/forms': 'forms', '/app/workflows': 'workflows',
  '/app/approvals/templates': 'approval_templates', '/app/reports': 'reports', '/app/tickets': 'support', '/app/settings': 'settings', '/app/rbac/users': 'user_roles',
}
