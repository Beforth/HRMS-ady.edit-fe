import type { Me } from '@/auth/AuthProvider'
import { NAV, PERM, REPORTS, SUPPORT, canSee, type NavLeaf } from '@/nav'

/** One searchable page or quick action in the header search. */
export interface PageHit { group: string; label: string; sub: string; url: string }

interface Extra extends NavLeaf { group: string; words?: string }

/** Pages and "do this" shortcuts that are not sidebar links. `words` are extra things people type for the same page. */
const EXTRA: Extra[] = [
  { group: 'Account', label: 'My profile', href: '/profile', words: 'account picture photo password change preferences phone bio' },
  { group: 'Account', label: 'Change password', href: '/profile', words: 'security profile' },
  { group: 'Settings', label: 'Company settings', href: '/settings/company', any: ['settings.view'], words: 'details logo address' },
  { group: 'Settings', label: 'HR settings', href: '/settings/hr', any: ['settings.view'], words: 'contact' },
  { group: 'Settings', label: 'Companies', href: '/settings/companies', any: ['settings.view'], words: 'company master' },
  { group: 'Settings', label: 'Resignation settings', href: '/settings/resignation', any: ['settings.view'], words: 'notice period' },
  { group: 'Settings', label: 'Email settings', href: '/settings/email', any: ['settings.manage_email'], words: 'smtp mail server' },
  { group: 'Settings', label: 'Email Templates', href: '/settings/email-templates', any: ['settings.manage_templates'], words: 'mail message' },
  { group: 'Settings', label: 'Leave Settings', href: '/leave/settings', any: ['leave.settings'], words: 'policy types allocation' },
  { group: 'Quick actions', label: 'Add employee', href: '/employees/new', any: [...PERM.employeeCreate], words: 'new create joining' },
  { group: 'Quick actions', label: 'Send onboarding link', href: '/employees', any: [...PERM.employeeCreate], words: 'invite candidate' },
  { group: 'Quick actions', label: 'Add department', href: '/departments/new', any: [...PERM.departmentManage], words: 'new create' },
  { group: 'Quick actions', label: 'Add designation', href: '/designations/new', any: ['org.manage_designations'], words: 'new create title' },
  { group: 'Quick actions', label: 'Add assets', href: '/assets/new', any: ['asset.create'], words: 'give laptop issue new' },
  { group: 'Quick actions', label: 'Add holiday', href: '/holidays/new', any: ['holiday.manage'], words: 'new create' },
  { group: 'Quick actions', label: 'Add job opening', href: '/recruitment/openings/new', any: ['recruitment.create_job'], words: 'new create post vacancy' },
  { group: 'Quick actions', label: 'Add applicant', href: '/recruitment/applicants/new', any: ['recruitment.create_applicant'], words: 'new create candidate' },
  { group: 'Quick actions', label: 'Create form', href: '/forms/new', any: ['forms.create'], words: 'new survey' },
  { group: 'Quick actions', label: 'Create workflow', href: '/workflows/new', superOnly: true, words: 'new automation' },
  { group: 'Quick actions', label: 'Create role', href: '/rbac/roles/new', superOnly: true, words: 'new rbac' },
  { group: 'Quick actions', label: 'Create permission', href: '/rbac/permissions/new', superOnly: true, words: 'new rbac code' },
  { group: 'Quick actions', label: 'New approval template', href: '/approvals/templates/new', any: ['workflow.approval_template_builder', 'workflow.approval_template_edit'], words: 'create approver' },
  { group: 'Quick actions', label: 'Add server', href: '/servers/new', any: ['server.manage'], words: 'new create remote' },
  { group: 'Quick actions', label: 'Add intranet app', href: '/intranet-apps/new', any: ['intranet.manage'], words: 'new create launcher' },
  { group: 'Quick actions', label: 'Add geofence location', href: '/settings/geofence/new', any: [...PERM.geofence], words: 'new create plant gps' },
  { group: 'Quick actions', label: 'Add WiFi network', href: '/settings/wifi/new', any: [...PERM.wifi], words: 'new create ssid' },
  { group: 'Quick actions', label: 'Add onboarding policy', href: '/onboarding/policies/new', any: ['onboarding_policy.create'], words: 'new create' },
  { group: 'Quick actions', label: 'Add email template', href: '/settings/email-templates/new', any: ['settings.manage_templates'], words: 'new create' },
  { group: 'Quick actions', label: 'Add webhook app', href: '/webhooks/new', superOnly: true, words: 'new create marketing crm connect' },
  { group: 'Quick actions', label: 'Add numbering series', href: '/numbering-series/new', superOnly: true, words: 'new create' },
  { group: 'Quick actions', label: 'Add holiday year', href: '/holidays/years/new', any: ['holiday.manage_years'], words: 'new create' },
  { group: 'Quick actions', label: 'Add weekly off', href: '/holidays/weekly-offs/new', any: ['holiday.manage_weekly_offs'], words: 'new create' },
]

/** Words people type for sidebar pages that the page name alone would miss. */
const NAV_WORDS: Record<string, string> = {
  '/attendance/check-in-out': 'punch clock in out attendance mark',
  '/attendance/records': 'swipe machine biometric',
  '/attendance/bulk-mark': 'mark many',
  '/leave': 'leaves approve approval',
  '/leave/balances': 'balance quota allocation',
  '/dsr/log': 'daily status report expense',
  '/dsr/history': 'daily status report expense',
  '/dsr/tracker': 'daily status report missing submitted',
  '/employees': 'staff people directory export import',
  '/people-mapping': 'reporting manager hierarchy',
  '/resignations': 'exit notice leaving',
  '/resignations/submit': 'exit notice leaving',
  '/recruitment/openings': 'jobs vacancy hiring',
  '/recruitment/applicants': 'candidates hiring interview',
  '/logs/audit': 'history activity who did',
  '/logs/machine': 'webhook machine swipes',
  '/rbac/roles': 'access rbac',
  '/rbac/users': 'assign role access rbac',
  '/rbac/permissions': 'codes access rbac',
  '/tickets': 'help bug feedback report problem',
}

type Item = PageHit & { hay: string; groupHay: string }

function allPages(user: Me): Item[] {
  const out: Item[] = []
  const add = (leaf: NavLeaf, group: string, words = '') => {
    if (!canSee(leaf, user)) return
    out.push({ group: 'Pages', label: leaf.label, sub: group, url: leaf.href, hay: `${leaf.label} ${words} ${NAV_WORDS[leaf.href] ?? ''}`.toLowerCase(), groupHay: group.toLowerCase() })
  }
  NAV.forEach((g) => g.items.forEach((i) => add(i, g.label)))
  add(REPORTS, 'Reports'); add(SUPPORT, 'Support')
  EXTRA.forEach((e) => {
    if (!canSee(e, user)) return
    out.push({ group: e.group === 'Quick actions' ? 'Quick actions' : 'Pages', label: e.label, sub: e.group === 'Quick actions' ? 'Quick action' : e.group, url: e.href, hay: `${e.label} ${e.words ?? ''}`.toLowerCase(), groupHay: e.group.toLowerCase() })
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
