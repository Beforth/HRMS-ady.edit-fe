import { useNavigate, useParams } from 'react-router-dom'
import LeaveReview from './LeaveReview'

export default function LeaveDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  return <LeaveReview key={id} id={id ?? ''} onDone={(kind) => navigate(kind === 'cancel' ? '/leave' : '/leave?tab=pending-approvals')} />
}
