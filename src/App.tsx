import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/auth/AuthProvider'
import AppLayout from '@/layout/AppLayout'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Jobs from '@/pages/public/Jobs'
import JobDetail from '@/pages/public/JobDetail'
import JobApply from '@/pages/public/JobApply'
import Onboarding from '@/pages/public/Onboarding'
import NotFound from '@/pages/NotFound'
import NoAccess from '@/pages/NoAccess'
import { PERM, SETTINGS } from '@/nav'
import SocketTest from '@/pages/admin/SocketTest'
import LeaveList from '@/pages/leave/LeaveList'
import LeaveDetail from '@/pages/leave/LeaveDetail'
import LeaveApply from '@/pages/leave/LeaveApply'
import LeaveBalances from '@/pages/leave/LeaveBalances'
import DsrHistory from '@/pages/dsr/DsrHistory'
import LogDsr from '@/pages/dsr/LogDsr'
import DsrTracker from '@/pages/dsr/DsrTracker'
import Employees from '@/pages/people/Employees'
import EmployeeForm from '@/pages/people/EmployeeForm'
import Departments from '@/pages/people/Departments'
import DepartmentForm from '@/pages/people/DepartmentForm'
import Designations from '@/pages/people/Designations'
import PeopleMapping from '@/pages/people/PeopleMapping'
import AttendanceRecords from '@/pages/attendance/AttendanceRecords'
import CheckInOut from '@/pages/attendance/CheckInOut'
import BulkMark from '@/pages/attendance/BulkMark'
import Resignations from '@/pages/resignations/Resignations'
import ResignationDetail from '@/pages/resignations/ResignationDetail'
import ResignationSubmit from '@/pages/resignations/ResignationSubmit'
import Submissions from '@/pages/onboarding/Submissions'
import SubmissionDetail from '@/pages/onboarding/SubmissionDetail'
import Policies from '@/pages/onboarding/Policies'
import Openings from '@/pages/recruitment/Openings'
import OpeningForm from '@/pages/recruitment/OpeningForm'
import Applicants from '@/pages/recruitment/Applicants'
import ApplicantDetail from '@/pages/recruitment/ApplicantDetail'
import ApplicantAdd from '@/pages/recruitment/ApplicantAdd'
import ReportsHome from '@/pages/reports/ReportsHome'
import ReportPage from '@/pages/reports/ReportPage'
import DsrReport from '@/pages/reports/DsrReport'
import EmployeeReports from '@/pages/reports/EmployeeReports'
import AttendanceRegister from '@/pages/reports/AttendanceRegister'
import Tickets from '@/pages/tickets/Tickets'
import Holidays from '@/pages/holidays/Holidays'
import HolidayYears from '@/pages/holidays/HolidayYears'
import WeeklyOffs from '@/pages/holidays/WeeklyOffs'
import HolidayForm from '@/pages/holidays/HolidayForm'
import HolidayYearForm from '@/pages/holidays/HolidayYearForm'
import WeeklyOffForm from '@/pages/holidays/WeeklyOffForm'
import ServerForm from '@/pages/admin/ServerForm'
import IntranetAppForm from '@/pages/admin/IntranetAppForm'
import WebhookForm from '@/pages/admin/WebhookForm'
import NumberingSeriesForm from '@/pages/admin/NumberingSeriesForm'
import GeofenceForm from '@/pages/settings/GeofenceForm'
import WifiForm from '@/pages/settings/WifiForm'
import PolicyForm from '@/pages/onboarding/PolicyForm'
import DesignationForm from '@/pages/people/DesignationForm'
import EmailTemplateForm from '@/pages/settings/EmailTemplateForm'
import Roles from '@/pages/rbac/Roles'
import RoleForm from '@/pages/rbac/RoleForm'
import Permissions from '@/pages/rbac/Permissions'
import PermissionForm from '@/pages/rbac/PermissionForm'
import UserRoles from '@/pages/rbac/UserRoles'
import UserPermissions from '@/pages/rbac/UserPermissions'
import PendingRequests from '@/pages/rbac/PendingRequests'
import ApprovalTemplates from '@/pages/approvals/Templates'
import ApprovalTemplateForm from '@/pages/approvals/TemplateForm'
import ApprovalMapping from '@/pages/approvals/Mapping'
import ApprovalMapped from '@/pages/approvals/Mapped'
import FormsList from '@/pages/forms/FormsList'
import FormEditor from '@/pages/forms/FormEditor'
import FormDetail from '@/pages/forms/FormDetail'
import FormResponses from '@/pages/forms/FormResponses'
import { ResponseView, ResponseEdit } from '@/pages/forms/ResponseView'
import AssetList from '@/pages/assets/AssetList'
import AssetForm from '@/pages/assets/AssetForm'
import EmployeeAssets from '@/pages/assets/EmployeeAssets'
import Profile from '@/pages/profile/Profile'
import AuditLogs from '@/pages/audit/AuditLogs'
import MachineLogs from '@/pages/audit/MachineLogs'
import WorkflowList from '@/pages/workflows/WorkflowList'
import WorkflowForm from '@/pages/workflows/WorkflowForm'
import WorkflowDetail from '@/pages/workflows/WorkflowDetail'
import StepForm from '@/pages/workflows/StepForm'
import Webhooks from '@/pages/admin/Webhooks'
import NumberingSeries from '@/pages/admin/NumberingSeries'
import Servers from '@/pages/admin/Servers'
import Geofence from '@/pages/settings/Geofence'
import SettingsHome from '@/pages/settings/SettingsHome'
import Settings from '@/pages/settings/Settings'
import EmailTemplates from '@/pages/settings/EmailTemplates'
import LeaveSettings from '@/pages/settings/LeaveSettings'
import WifiNetworks from '@/pages/settings/WifiNetworks'
import IntranetApps from '@/pages/admin/IntranetApps'
import AttendanceSummary from '@/pages/attendance/AttendanceSummary'
import LeaveDashboard from '@/pages/leave/LeaveDashboard'
import { Toaster } from '@/components/ui/toast'

/** Blocks a page the user has no permission for (superuser passes), instead of opening it and failing on the API. */
function Guard({ any = [], superOnly, forms, children }: { any?: readonly string[]; superOnly?: boolean; forms?: boolean; children: React.ReactNode }) {
  const { can, user } = useAuth()
  const ok = superOnly ? !!user?.is_superuser : forms ? !!user && (user.is_superuser || user.has_form_access) : can(...any)
  return ok ? children : <NoAccess />
}

function RequireLogin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="grid min-h-dvh place-items-center"><Spinner /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return children
}

export default function App() {
  const { loading } = useAuth()
  return (
    <>
    <Toaster />
    <Routes>
      <Route path="/login" element={loading ? null : <Login />} />
      {/* No login needed: careers pages and the candidate onboarding form */}
      <Route path="/jobs" element={<Jobs />} />
      <Route path="/jobs/:slug" element={<JobDetail />} />
      <Route path="/jobs/:slug/apply" element={<JobApply />} />
      <Route path="/join/:token" element={<Onboarding />} />
      <Route element={<RequireLogin><AppLayout /></RequireLogin>}>
        <Route index element={<Home />} />
        <Route path="leave" element={<Guard any={PERM.leaveList}><LeaveList /></Guard>} />
        <Route path="leave/dashboard" element={<Guard any={PERM.leaveDashboard}><LeaveDashboard /></Guard>} />
        <Route path="leave/balances" element={<Guard any={PERM.leaveBalances}><LeaveBalances /></Guard>} />
        <Route path="leave/apply" element={<Guard any={PERM.leaveApply}><LeaveApply /></Guard>} />
        <Route path="dsr/log" element={<Guard any={PERM.dsrLog}><LogDsr /></Guard>} />
        <Route path="dsr/tracker" element={<Guard any={PERM.dsrTracker}><DsrTracker /></Guard>} />
        <Route path="employees" element={<Guard any={PERM.employees}><Employees /></Guard>} />
        <Route path="departments" element={<Guard any={PERM.departments}><Departments /></Guard>} />
        <Route path="departments/new" element={<Guard any={PERM.departmentManage}><DepartmentForm /></Guard>} />
        <Route path="departments/:id/edit" element={<Guard any={PERM.departmentManage}><DepartmentForm /></Guard>} />
        <Route path="designations" element={<Guard any={PERM.designations}><Designations /></Guard>} />
        <Route path="people-mapping" element={<Guard any={PERM.peopleMapping}><PeopleMapping /></Guard>} />
        <Route path="attendance/check-in-out" element={<Guard any={PERM.checkInOut}><CheckInOut /></Guard>} />
        <Route path="attendance/bulk-mark" element={<Guard any={PERM.attendanceAll}><BulkMark /></Guard>} />
        <Route path="attendance/summary" element={<Guard any={PERM.attendanceAll}><AttendanceSummary /></Guard>} />
        <Route path="resignations" element={<Guard any={PERM.resignations}><Resignations /></Guard>} />
        <Route path="resignations/submit" element={<Guard any={PERM.resignationSubmit}><ResignationSubmit /></Guard>} />
        <Route path="resignations/:id" element={<Guard any={PERM.resignations}><ResignationDetail /></Guard>} />
        <Route path="onboarding/submissions" element={<Guard any={PERM.onboarding}><Submissions /></Guard>} />
        <Route path="onboarding/submissions/:id" element={<Guard any={PERM.onboarding}><SubmissionDetail /></Guard>} />
        <Route path="onboarding/policies" element={<Guard any={PERM.policies}><Policies /></Guard>} />
        <Route path="recruitment/openings" element={<Guard any={PERM.recruitment}><Openings /></Guard>} />
        <Route path="recruitment/openings/new" element={<Guard any={['recruitment.create_job']}><OpeningForm /></Guard>} />
        <Route path="recruitment/openings/:id" element={<Guard any={['recruitment.edit_job']}><OpeningForm /></Guard>} />
        <Route path="recruitment/applicants" element={<Guard any={PERM.recruitment}><Applicants /></Guard>} />
        <Route path="recruitment/applicants/new" element={<Guard any={['recruitment.create_applicant']}><ApplicantAdd /></Guard>} />
        <Route path="recruitment/applicants/:id" element={<Guard any={['recruitment.view_applicants', 'recruitment.manage_applicants']}><ApplicantDetail /></Guard>} />
        <Route path="reports" element={<Guard any={PERM.reports}><ReportsHome /></Guard>} />
        <Route path="reports/dsr-report" element={<Guard any={['reports.dsr']}><DsrReport /></Guard>} />
        <Route path="reports/attendance-register" element={<Guard any={['reports.attendance']}><AttendanceRegister /></Guard>} />
        <Route path="reports/employee-reports" element={<Guard any={['reports.employee']}><EmployeeReports /></Guard>} />
        <Route path="reports/:slug" element={<Guard any={PERM.reports}><ReportPage /></Guard>} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="holidays" element={<Guard any={PERM.holidays}><Holidays /></Guard>} />
        <Route path="holidays/years" element={<Guard any={PERM.holidays}><HolidayYears /></Guard>} />
        <Route path="holidays/weekly-offs" element={<Guard any={PERM.holidays}><WeeklyOffs /></Guard>} />
        <Route path="holidays/new" element={<Guard any={['holiday.manage']}><HolidayForm /></Guard>} />
        <Route path="holidays/:id/edit" element={<Guard any={['holiday.manage']}><HolidayForm /></Guard>} />
        <Route path="holidays/years/new" element={<Guard any={['holiday.manage_years']}><HolidayYearForm /></Guard>} />
        <Route path="holidays/years/:id/edit" element={<Guard any={['holiday.manage_years']}><HolidayYearForm /></Guard>} />
        <Route path="holidays/weekly-offs/new" element={<Guard any={['holiday.manage_weekly_offs']}><WeeklyOffForm /></Guard>} />
        <Route path="holidays/weekly-offs/:id/edit" element={<Guard any={['holiday.manage_weekly_offs']}><WeeklyOffForm /></Guard>} />
        <Route path="servers/new" element={<Guard any={['server.manage']}><ServerForm /></Guard>} />
        <Route path="servers/:id/edit" element={<Guard any={['server.manage']}><ServerForm /></Guard>} />
        <Route path="intranet-apps/new" element={<Guard any={['intranet.manage']}><IntranetAppForm /></Guard>} />
        <Route path="intranet-apps/:id/edit" element={<Guard any={['intranet.manage']}><IntranetAppForm /></Guard>} />
        <Route path="settings/geofence/new" element={<Guard any={PERM.geofence}><GeofenceForm /></Guard>} />
        <Route path="settings/geofence/:id/edit" element={<Guard any={PERM.geofence}><GeofenceForm /></Guard>} />
        <Route path="settings/wifi/new" element={<Guard any={PERM.wifi}><WifiForm /></Guard>} />
        <Route path="settings/wifi/:id/edit" element={<Guard any={PERM.wifi}><WifiForm /></Guard>} />
        <Route path="onboarding/policies/new" element={<Guard any={['onboarding_policy.create']}><PolicyForm /></Guard>} />
        <Route path="onboarding/policies/:id/edit" element={<Guard any={['onboarding_policy.edit']}><PolicyForm /></Guard>} />
        <Route path="designations/new" element={<Guard any={['org.manage_designations']}><DesignationForm /></Guard>} />
        <Route path="designations/:id/edit" element={<Guard any={['org.manage_designations']}><DesignationForm /></Guard>} />
        <Route path="settings/email-templates/new" element={<Guard any={['settings.manage_templates']}><EmailTemplateForm /></Guard>} />
        <Route path="settings/email-templates/:id/edit" element={<Guard any={['settings.manage_templates']}><EmailTemplateForm /></Guard>} />
        <Route path="rbac/roles" element={<Guard superOnly><Roles /></Guard>} />
        <Route path="rbac/roles/new" element={<Guard superOnly><RoleForm /></Guard>} />
        <Route path="rbac/roles/:id/edit" element={<Guard superOnly><RoleForm /></Guard>} />
        <Route path="rbac/permissions" element={<Guard superOnly><Permissions /></Guard>} />
        <Route path="rbac/permissions/new" element={<Guard superOnly><PermissionForm /></Guard>} />
        <Route path="rbac/users" element={<Guard superOnly><UserRoles /></Guard>} />
        <Route path="rbac/users/:id/permissions" element={<Guard any={['rbac.assign_permissions']}><UserPermissions /></Guard>} />
        <Route path="approvals/templates" element={<Guard any={['workflow.approval_template_builder', 'workflow.approval_template_edit']}><ApprovalTemplates /></Guard>} />
        <Route path="approvals/templates/new" element={<Guard any={['workflow.approval_template_builder', 'workflow.approval_template_edit']}><ApprovalTemplateForm /></Guard>} />
        <Route path="approvals/templates/:id/edit" element={<Guard any={['workflow.approval_template_builder', 'workflow.approval_template_edit']}><ApprovalTemplateForm /></Guard>} />
        <Route path="approvals/mapping" element={<Guard any={['workflow.approval_template_builder', 'workflow.approval_template_edit']}><ApprovalMapping /></Guard>} />
        <Route path="approvals/mapped" element={<Guard any={['workflow.approval_template_builder', 'workflow.approval_template_edit']}><ApprovalMapped /></Guard>} />
        <Route path="forms" element={<Guard forms><FormsList /></Guard>} />
        <Route path="forms/new" element={<Guard any={['forms.create']}><FormEditor /></Guard>} />
        <Route path="forms/:id" element={<Guard forms><FormDetail /></Guard>} />
        <Route path="forms/:id/edit" element={<Guard any={['forms.edit']}><FormEditor /></Guard>} />
        <Route path="forms/:id/responses" element={<Guard forms><FormResponses /></Guard>} />
        <Route path="forms/:id/responses/:rid" element={<Guard forms><ResponseView /></Guard>} />
        <Route path="forms/:id/responses/:rid/edit" element={<Guard forms><ResponseEdit /></Guard>} />
        <Route path="workflows" element={<Guard superOnly><WorkflowList /></Guard>} />
        <Route path="workflows/new" element={<Guard superOnly><WorkflowForm /></Guard>} />
        <Route path="workflows/:id" element={<Guard superOnly><WorkflowDetail /></Guard>} />
        <Route path="workflows/:id/edit" element={<Guard superOnly><WorkflowForm /></Guard>} />
        <Route path="workflows/:id/steps/new" element={<Guard superOnly><StepForm /></Guard>} />
        <Route path="workflows/:id/steps/:sid/edit" element={<Guard superOnly><StepForm /></Guard>} />
        <Route path="profile" element={<Profile />} />
        <Route path="assets" element={<Guard any={['asset.view']}><AssetList /></Guard>} />
        <Route path="assets/new" element={<Guard any={['asset.create']}><AssetForm /></Guard>} />
        <Route path="assets/employee/:id" element={<Guard any={['asset.view']}><EmployeeAssets /></Guard>} />
        <Route path="socket-test" element={<Guard superOnly><SocketTest /></Guard>} />
        <Route path="logs/audit" element={<Guard superOnly><AuditLogs /></Guard>} />
        <Route path="logs/machine" element={<Guard superOnly><MachineLogs /></Guard>} />
        <Route path="rbac/pending" element={<Guard any={['rbac.approve_assignments']}><PendingRequests /></Guard>} />
        <Route path="webhooks/new" element={<Guard superOnly><WebhookForm /></Guard>} />
        <Route path="webhooks/:id/edit" element={<Guard superOnly><WebhookForm /></Guard>} />
        <Route path="webhooks" element={<Guard superOnly><Webhooks /></Guard>} />
        <Route path="numbering-series/new" element={<Guard superOnly><NumberingSeriesForm /></Guard>} />
        <Route path="numbering-series" element={<Guard superOnly><NumberingSeries /></Guard>} />
        <Route path="settings" element={<Guard any={SETTINGS}><SettingsHome /></Guard>} />
        <Route path="settings/email-templates" element={<Guard any={['settings.manage_templates']}><EmailTemplates /></Guard>} />
        <Route path="settings/:tab" element={<Guard any={['settings.view']}><Settings /></Guard>} />
        <Route path="leave/settings" element={<Guard any={['leave.settings']}><LeaveSettings /></Guard>} />
        <Route path="settings/geofence" element={<Guard any={PERM.geofence}><Geofence /></Guard>} />
        <Route path="settings/wifi" element={<Guard any={PERM.wifi}><WifiNetworks /></Guard>} />
        <Route path="servers" element={<Guard any={PERM.servers}><Servers /></Guard>} />
        <Route path="intranet-apps" element={<Guard any={PERM.intranet}><IntranetApps /></Guard>} />
        <Route path="attendance/records" element={<Guard any={PERM.attendanceRecords}><AttendanceRecords kind="machine" /></Guard>} />
        <Route path="attendance/web-records" element={<Guard any={PERM.attendanceRecords}><AttendanceRecords kind="web" /></Guard>} />
        <Route path="employees/new" element={<Guard any={PERM.employeeCreate}><EmployeeForm /></Guard>} />
        <Route path="employees/:id/edit" element={<Guard any={PERM.employeeEdit}><EmployeeForm /></Guard>} />
        <Route path="dsr/history" element={<Guard any={PERM.dsrHistory}><DsrHistory /></Guard>} />
        {/* A request page has no permission code of its own: the server only lets the applicant, HR/admin or a current approver in. */}
        <Route path="leave/:id" element={<LeaveDetail />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </>
  )
}
