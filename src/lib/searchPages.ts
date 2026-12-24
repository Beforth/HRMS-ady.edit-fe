import type { Me } from '@/auth/AuthProvider'
import { NAV, PERM, REPORTS, SUPPORT, canSee, type NavLeaf } from '@/nav'

/** One searchable page or quick action in the header search. */
export interface PageHit { group: string; label: string; sub: string; url: string }

interface Extra extends NavLeaf { group: string; words?: string }

/** Pages and "do this" shortcuts that are not sidebar links. `words` are extra things people type for the same page. */
const EXTRA: Extra[] = [
  { group: 'Account', label: 'My profile', href: '/app/profile', words: 'account picture photo password change preferences phone bio' },
  { group: 'Account', label: 'Change password', href: '/app/profile', words: 'security profile' },
  { group: 'Settings', label: 'Company settings', href: '/app/settings/company', any: ['settings.view'], words: 'details logo address' },
  { group: 'Settings', label: 'HR settings', href: '/app/settings/hr', any: ['settings.view'], words: 'contact' },
  { group: 'Settings', label: 'Companies', href: '/app/settings/companies', any: ['settings.view'], words: 'company master' },
  { group: 'Settings', label: 'Resignation settings', href: '/app/settings/resignation', any: ['settings.view'], words: 'notice period' },
  { group: 'Settings', label: 'Email settings', href: '/app/settings/email', any: ['settings.manage_email'], words: 'smtp mail server' },
  { group: 'Settings', label: 'Email Templates', href: '/app/settings/email-templates', any: ['settings.manage_templates'], words: 'mail message' },
  { group: 'Settings', label: 'Leave Settings', href: '/app/leave/settings', any: ['leave.settings'], words: 'policy types allocation' },
  { group: 'Quick actions', label: 'Add employee', href: '/app/employees/new', any: [...PERM.employeeCreate], words: 'new create joining' },
  { group: 'Quick actions', label: 'Send onboarding link', href: '/app/employees', any: [...PERM.employeeCreate], words: 'invite candidate' },
  { group: 'Quick actions', label: 'Add department', href: '/app/departments/new', any: [...PERM.departmentManage], words: 'new create' },
  { group: 'Quick actions', label: 'Add designation', href: '/app/designations/new', any: ['org.manage_designations'], words: 'new create title' },
  { group: 'Quick actions', label: 'Add assets', href: '/app/assets/new', any: ['asset.create'], words: 'give laptop issue new' },
  { group: 'Quick actions', label: 'Add holiday', href: '/app/holidays/new', any: ['holiday.manage'], words: 'new create' },
  { group: 'Quick actions', label: 'Add job opening', href: '/app/recruitment/openings/new', any: ['recruitment.create_job'], words: 'new create post vacancy' },
  { group: 'Quick actions', label: 'Add applicant', href: '/app/recruitment/applicants/new', any: ['recruitment.create_applicant'], words: 'new create candidate' },
  { group: 'Quick actions', label: 'Create form', href: '/app/forms/new', any: ['forms.create'], words: 'new survey' },
  { group: 'Quick actions', label: 'Create workflow', href: '/app/workflows/new', superOnly: true, words: 'new automation' },
  { group: 'Quick actions', label: 'Create role', href: '/app/rbac/roles/new', superOnly: true, words: 'new rbac' },
  { group: 'Quick actions', label: 'Create permission', href: '/app/rbac/permissions/new', superOnly: true, words: 'new rbac code' },
  { group: 'Quick actions', label: 'New approval template', href: '/app/approvals/templates/new', any: ['workflow.approval_template_builder', 'workflow.approval_template_edit'], words: 'create approver' },
  { group: 'Quick actions', label: 'Add server', href: '/app/servers/new', any: ['server.manage'], words: 'new create remote' },
  { group: 'Quick actions', label: 'Add intranet app', href: '/app/intranet-apps/new', any: ['intranet.manage'], words: 'new create launcher' },
  { group: 'Quick actions', label: 'Add geofence location', href: '/app/settings/geofence/new', any: [...PERM.geofence], words: 'new create plant gps' },
  { group: 'Quick actions', label: 'Add WiFi network', href: '/app/settings/wifi/new', any: [...PERM.wifi], words: 'new create ssid' },
  { group: 'Quick actions', label: 'Add onboarding policy', href: '/app/onboarding/policies/new', any: ['onboarding_policy.create'], words: 'new create' },
  { group: 'Quick actions', label: 'Add email template', href: '/app/settings/email-templates/new', any: ['settings.manage_templates'], words: 'new create' },
  { group: 'Quick actions', label: 'Add numbering series', href: '/app/numbering-series/new', superOnly: true, words: 'new create' },
  { group: 'Quick actions', label: 'Add holiday year', href: '/app/holidays/years/new', any: ['holiday.manage_years'], words: 'new create' },
  { group: 'Quick actions', label: 'Add weekly off', href: '/app/holidays/weekly-offs/new', any: ['holiday.manage_weekly_offs'], words: 'new create' },
]

/** Words people type for sidebar pages that the page name alone would miss. */
const NAV_WORDS: Record<string, string> = {
  '/app/attendance/check-in-out': 'punch clock in out attendance mark',
  '/app/attendance/records': 'swipe machine biometric',
  '/app/attendance/bulk-mark': 'mark many',
  '/app/leave': 'leaves approve approval',
  '/app/leave/balances': 'balance quota allocation',
  '/app/dsr/log': 'daily status report expense',
  '/app/dsr/history': 'daily status report expense',
  '/app/dsr/tracker': 'daily status report missing submitted',
  '/app/employees': 'staff people directory export import',
  '/app/people-mapping': 'reporting manager hierarchy',
  '/app/resignations': 'exit notice leaving',
  '/app/resignations/submit': 'exit notice leaving',
  '/app/recruitment/openings': 'jobs vacancy hiring',
  '/app/recruitment/applicants': 'candidates hiring interview',
  '/app/logs/audit': 'history activity who did',
  '/app/logs/machine': 'webhook machine swipes',
  '/app/rbac/roles': 'access rbac',
  '/app/rbac/users': 'assign role access rbac',
  '/app/rbac/permissions': 'codes access rbac',
  '/app/tickets': 'help bug feedback report problem',
}

type Item = PageHit & { hay: string; groupHay: string }

function allPages(user: Me): Item[] {
  const out: Item[] = []
  const add = (leaf: NavLeaf, group: string, words = '') => {
    if (!leaf.href.startsWith('/app/') || !canSee(leaf, user)) return
    out.push({ group: 'Pages', label: leaf.label, sub: group, url: leaf.href.slice(4), hay: `${leaf.label} ${words} ${NAV_WORDS[leaf.href] ?? ''}`.toLowerCase(), groupHay: group.toLowerCase() })
  }
  NAV.forEach((g) => g.items.forEach((i) => add(i, g.label)))
  add(REPORTS, 'Reports'); add(SUPPORT, 'Support')
  EXTRA.forEach((e) => {
    if (!e.href.startsWith('/app/') || !canSee(e, user)) return
    out.push({ group: e.group === 'Quick actions' ? 'Quick actions' : 'Pages', label: e.label, sub: e.group === 'Quick actions' ? 'Quick action' : e.group, url: e.href.slice(4), hay: `${e.label} ${e.words ?? ''}`.toLowerCase(), groupHay: e.group.toLowerCase() })
  })
  return out
}

/** Every page or quick action this person may open whose name (or keywords) contain all the typed words. */
export function searchPages(user: Me, query: string): PageHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const all = allPages(user)
  // Names and keywords first; pages that only share a menu heading ("Admin", "Attendance & Leave") come after, and only to fill up the list.
  const byName = all.filter((p) => words.every((w) => p.hay.includes(w)))
  const byGroup = all.filter((p) => !byName.includes(p) && words.every((w) => (p.hay + ' ' + p.groupHay).includes(w)))
  byName.sort((a, b) => Number(b.label.toLowerCase().startsWith(words[0]!)) - Number(a.label.toLowerCase().startsWith(words[0]!)))
  const seen = new Set<string>()
  return [...byName, ...(byName.length >= 3 ? [] : byGroup)]
    .filter((p) => { const k = p.label + p.url; if (seen.has(k)) return false; seen.add(k); return true })
    .slice(0, 8)
    .map(({ hay: _hay, groupHay: _g, ...p }) => p)
}
