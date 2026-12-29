import {
  BriefcaseIcon, CalendarDaysIcon, ClipboardListIcon, ClockIcon, ShieldCheckIcon, UsersIcon, WalletIcon,
} from '@/components/ui/icons'

/** Each group has its own icon colour (whole class names for Tailwind). The icon sits in a tinted tile in the group heading. */
export const LOOK: Record<string, { icon: React.ReactNode; text: string }> = {
  Attendance: { icon: <ClockIcon />, text: 'text-success' },
  Leave: { icon: <CalendarDaysIcon />, text: 'text-info' },
  'DSR and tasks': { icon: <ClipboardListIcon />, text: 'text-warning' },
  Expenses: { icon: <WalletIcon />, text: 'text-primary' },
  'People and exits': { icon: <UsersIcon />, text: 'text-violet-600 dark:text-violet-300' },
  Hiring: { icon: <BriefcaseIcon />, text: 'text-cyan-600 dark:text-cyan-300' },
  'Data quality and audit': { icon: <ShieldCheckIcon />, text: 'text-destructive' },
}
export const FALLBACK = LOOK.Expenses
