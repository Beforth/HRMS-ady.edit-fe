import { useNavigate } from 'react-router-dom'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ClipboardCheckIcon, FileTextIcon, SquarePlusIcon, UserPlusIcon } from '@/components/ui/icons'
import { Tooltip } from '@/components/ui/tooltip'
import { useAuth } from '@/auth/AuthProvider'

/** The "+" in the top bar: jump straight to adding a DSR, assigning a task or adding an expense report (for people with an employee record). */
export function AddTaskMenu() {
  const { user, can } = useAuth()
  const navigate = useNavigate()
  if (!user?.employee_id) return null
  return (
    <DropdownMenu>
      <Tooltip content="Add Task">
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="Add task" className="hidden size-9 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 md:grid">
            <SquarePlusIcon className="size-5" />
          </button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={() => navigate('/dsr/log')}><ClipboardCheckIcon /> Add DSR</DropdownMenuItem>
        {can('dsr.assign_task') && <DropdownMenuItem onSelect={() => navigate('/dsr/log?dsr_type=assign')}><UserPlusIcon /> Assign DSR Task</DropdownMenuItem>}
        {can('expense_report.create') && <DropdownMenuItem onSelect={() => navigate('/dsr/log?dsr_type=expense')}><FileTextIcon /> Add Expense Report</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
