import { test } from 'node:test'
import assert from 'node:assert/strict'
import { describeForm, describeSave } from '../src/lib/activity.ts'

test('saves', () => {
  const eq = (want: string | null, ...args: Parameters<typeof describeSave>) => assert.equal(describeSave(...args), want)
  eq('Created department Sales', '/api/app/departments/create/', { name: 'Sales' })
  eq('Updated department Sales', '/api/app/departments/5/edit/', { name: 'Sales' })
  eq('Deleted department Sales', '/api/app/departments/5/delete/', {}, 'Delete “Sales”?')
  eq('Deleted department Sales', '/api/app/departments/5/delete/', {}, 'Delete Sales?')
  eq('Deleted role Clerk', '/api/app/rbac/roles/5/delete/', {}, 'Delete role “Clerk”?')
  eq('Deleted an employee', '/api/app/employees/5/delete/', {}, 'Delete employee?')
  eq('Deleted 3 departments', '/api/app/departments/bulk-delete/', { ids: [1, 2, 3] })
  eq('Deleted 2 onboarding policies', '/api/app/onboarding/policies/bulk-delete/', { ids: [1, 2] })
  eq('Approved a leave request', '/api/app/leave/9/approve/', { comments: 'x' })
  eq('Approved leave requests', '/leave/bulk-approve/', new URLSearchParams('ids=1&ids=2'))
  eq('Rejected 2 resignations', '/api/app/resignations/bulk/reject/', { ids: [1, 2] })
  eq('Created workflow step Notify', '/api/app/workflows/3/steps/add/', { name: 'Notify' })
  eq('Updated a form answer', '/api/app/forms/1/responses/2/edit/', { name: 'private' })
  eq('Updated company settings', '/api/app/settings/company/save/')
  eq('Deleted 2 holidays', '/api/app/holidays/bulk-delete/', { ids: [1, 2] })
  eq('Imported leave balances', '/api/app/imports/leave-balances/')
  eq('Exported employees', '/employees/export/')
  eq('Exported audit logs', '/audit-logs/?export=csv')
  eq('Saved changes', '/api/app/something/new/')
  const fd = new FormData(); fd.append('first_name', 'Asha'); fd.append('last_name', 'Rao')
  eq('Created employee Asha Rao', '/api/app/employees/create/', fd)
  for (const p of ['/api/app/departments/5/managers/preview/', '/api/app/ws-ticket/', '/api/app/notifications/read-all/', '/api/app/attendance/geofence/', '/api/app/login/', '/api/app/todo/4/toggle/']) eq(null, p)
})

test('form headings', () => {
  assert.equal(describeForm('Add Department', '/departments/new'), 'Creating a department')
  assert.equal(describeForm('Edit Sales', '/departments/5/edit'), 'Editing department Sales')
  assert.equal(describeForm('Edit undefined', '/employees/5/edit'), 'Editing an employee')
  assert.equal(describeForm('Edit email account', '/settings'), 'Editing an email account')
  assert.equal(describeForm('Delete “Sales”?', '/departments'), 'Deleting Sales')
  assert.equal(describeForm('Departments', '/departments'), null)
})
