// Words for "Who's Online": what a page, popup or save means, e.g. "Creating a department", "Created department Sales".
// Pure text in, text out. Check: node --test scripts/activity.test.ts

/** Things people add, edit and delete, by API path without ids. The page paths of the forms are the same or listed below. */
const NOUNS: Record<string, string> = {
  departments: 'department', designations: 'designation', employees: 'employee', 'employees/documents': 'employee document',
  'email-templates': 'email template', 'rbac/roles': 'role', 'rbac/permissions': 'permission', 'rbac/users/permissions': 'extra permission',
  'approvals/templates': 'approval template', 'approvals/mapped': 'approval route', forms: 'form', 'forms/responses': 'form answer',
  'forms/webhooks': 'webhook', workflows: 'workflow', 'workflows/steps': 'workflow step',
  assets: 'asset', 'settings/companies': 'company', 'settings/email': 'email account', geofence: 'geofence location',
  'wifi-networks': 'WiFi network', 'attendance/records': 'attendance record', 'onboarding/policies': 'onboarding policy',
  'onboarding/submissions': 'onboarding submission', 'recruitment/openings': 'job opening', 'recruitment/applicants': 'applicant',
  holidays: 'holiday', 'holidays/years': 'holiday year', 'holidays/weekly-offs': 'weekly off', 'numbering-series': 'numbering series',
  webhooks: 'webhook', servers: 'server', 'intranet-apps': 'intranet app', leave: 'leave request', resignations: 'resignation', dsr: 'DSR',
  'daily-service-reports': 'DSR', 'dsr/expense': 'expense report', 'rbac/pending': 'permission request', 'rbac/batches': 'permission request',
}

const VERBS: Record<string, string> = {
  create: 'Created', add: 'Created', edit: 'Updated', update: 'Updated', save: 'Updated', toggle: 'Updated', delete: 'Deleted', remove: 'Removed',
  approve: 'Approved', reject: 'Rejected', cancel: 'Cancelled',
}

/** Saves that are not simply "verb + thing". */
const SPECIAL: Record<string, string> = {
  'leave/apply': 'Applied for leave', 'resignations/submit': 'Submitted a resignation', 'dsr/log': 'Logged a DSR',
  'attendance/check-in-out': 'Marked attendance', 'attendance/bulk-mark': 'Marked attendance in bulk',
  'departments/managers/apply': 'Updated department approvers', 'departments/managers/fill-empty': 'Updated department approvers',
  'people-mapping/apply': 'Updated people mapping', 'approvals/mapping/save': 'Mapped approval templates',
  'approvals/templates/assign': 'Assigned an approval template', 'approvals/templates/unassign': 'Unassigned an approval template',
  'employees/password': 'Reset an employee password', 'employees/send-onboarding': 'Sent onboarding emails',
  'email-templates/send': 'Sent an email', 'recruitment/applicants/send-email': 'Emailed an applicant', 'recruitment/applicants/induct': 'Inducted an applicant',
  'settings/company/save': 'Updated company settings', 'settings/hr/save': 'Updated HR settings', 'settings/leave/save': 'Updated leave settings',
  'settings/resignation/save': 'Updated resignation settings', 'settings/email/default': 'Changed the default email account', 'settings/email/test': 'Sent a test email',
  'geofence/switches': 'Updated geofencing settings', 'wifi-networks/switch': 'Updated WiFi settings', 'servers/access/save': 'Updated server access',
  'webhooks/new-secret': 'Made a new webhook secret', 'webhooks/test': 'Tested a webhook', 'webhooks/messages/resend': 'Sent a webhook message again',
  'rbac/users/assign-role': 'Assigned a role', 'rbac/users/roles/remove': 'Removed a role from a person', 'rbac/users/permissions/request': 'Requested extra permissions',
  'onboarding/create-link': 'Created an onboarding link', 'onboarding/submissions/resend-welcome': 'Resent a welcome email',
  'resignations/schedule-interview': 'Scheduled an exit interview', 'resignations/handover': 'Updated a handover',
  'logs/audit/prune': 'Deleted old audit logs', 'tickets/create': 'Raised a support ticket', 'tickets/feedback': 'Sent feedback',
  'forms/assignments/add': 'Shared a form with a person', 'forms/assignments/remove': 'Stopped sharing a form with a person',
  'employees/export': 'Exported employees', 'assets/export': 'Exported assets', 'leave/export': 'Exported leave requests',
  'leave/balances/export': 'Exported leave balances', 'attendance/export': 'Exported attendance', 'audit-logs': 'Exported audit logs',
  'profile/save': 'Updated their profile', 'profile/password': 'Changed their password', 'profile/preferences': 'Updated their preferences',
}

/** Requests that save nothing worth telling others about. */
const SILENT = /^(ws-ticket|login|logout|notifications?|todo|attendance\/geofence)(\/|$)|(^|\/)preview$/

/** Records whose name stays private: only "Updated a form answer". */
const NAMELESS = new Set(['forms/responses', 'leave', 'resignations', 'dsr', 'daily-service-reports', 'dsr/expense'])

const PLURAL: Record<string, string> = { company: 'companies', 'numbering series': 'numbering series' }
const plural = (noun: string) => PLURAL[noun] ?? (/[^aeiou]y$/.test(noun) ? `${noun.slice(0, -1)}ies` : `${noun}s`)
const a = (noun: string) => (noun === 'numbering series' ? noun : `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`)
const lowerFirst = (s: string) => (/^[A-Z][a-z]+( |$)/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s)

function nameIn(body: unknown): string {
  const get = (k: string) => {
    const v = body instanceof URLSearchParams || body instanceof FormData ? body.get(k) : (body as Record<string, unknown> | null | undefined)?.[k]
    return typeof v === 'string' ? v.trim() : ''
  }
  return get('name') || get('title') || [get('first_name'), get('last_name')].filter(Boolean).join(' ')
}

/** What a successful save did, or null when it is not worth showing. `popup` is the title of the open popup, e.g. `Delete “Sales”?`. */
export function describeSave(path: string, body?: unknown, popup = ''): string | null {
  const parts = path.split('?')[0]!.replace(/^\/(api\/app\/|api\/)?/, '').split('/').filter((s) => s && !/^\d+$/.test(s))
  const key = parts.join('/')
  if (SILENT.test(key)) return null
  if (SPECIAL[key]) return SPECIAL[key]
  if (parts[0] === 'imports') return `Imported ${(parts[1] ?? 'a file').replace(/-/g, ' ')}`
  const last = parts.pop() ?? ''
  if (parts.at(-1) === 'bulk') parts.pop()
  const bulk = last.startsWith('bulk-') || key.includes('/bulk/')
  const resource = parts.join('/'), noun = NOUNS[resource], verb = VERBS[last.replace('bulk-', '')]
  if (!noun || !verb) return 'Saved changes'
  if (bulk) {
    const ids = (body as { ids?: unknown } | null | undefined)?.ids
    return Array.isArray(ids) ? (ids.length === 1 ? `${verb} ${a(noun)}` : `${verb} ${ids.length} ${plural(noun)}`) : `${verb} ${plural(noun)}`
  }
  const name = NAMELESS.has(resource) ? '' : verb === 'Deleted' ? (/“(.+)”\?$/.exec(popup)?.[1] ?? /^Delete ([A-Z].*)\?$/.exec(popup)?.[1] ?? '') : nameIn(body)
  return name ? `${verb} ${noun} ${name}` : `${verb} ${a(noun)}`
}

/** "Add Department" -> "Creating a department", "Edit Sales" on /departments/5/edit -> "Editing department Sales". Null for any other heading. */
export function describeForm(heading: string, pathname = ''): string | null {
  const [, word, rest = ''] = /^(Add|New|Create|Edit|Delete) (.+)$/.exec(heading.trim()) ?? []
  if (!word) return null
  if (word === 'Delete') return `Deleting ${rest.replace(/\?$/, '').replace(/[“”]/g, '')}`
  if (word !== 'Edit') return rest === 'people' || rest === 'assets' ? `Adding ${rest}` : `Creating ${a(lowerFirst(rest))}`
  const noun = NOUNS[pathname.split('/').filter((s) => s && !/^\d+$/.test(s) && s !== 'edit').join('/')]
  if (rest === 'undefined') return noun ? `Editing ${a(noun)}` : 'Editing' // the record is still loading
  return /^[a-z]/.test(rest) ? `Editing ${a(rest)}` : `Editing ${noun ? `${noun} ` : ''}${rest}`
}
