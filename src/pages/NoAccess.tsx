import { Alert } from '@/components/ui/alert'
import { PageHeader } from '@/components/ui/app-shell'

export default function NoAccess() {
  return (
    <>
      <PageHeader title="No access" />
      <Alert variant="danger" title="You do not have permission to open this page.">
        Ask your administrator to give your role the permission for it.
      </Alert>
    </>
  )
}
