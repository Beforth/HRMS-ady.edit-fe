import { NotificationBell } from '@/components/NotificationBell'
import { GlobalSearch } from '@/components/GlobalSearch'
import { WhatsNew, firstVisitOfVersion } from '@/components/WhatsNew'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AppContent, AppShell, Topbar } from '@/components/ui/app-shell'
import { Breadcrumbs } from './Breadcrumbs'
import { Avatar } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ClipboardCheckIcon, LogOutIcon, CogIcon, TicketIcon, UserIcon } from '@/components/ui/icons'
import { Tooltip } from '@/components/ui/tooltip'
import { AddTaskMenu } from '@/components/AddTaskMenu'
import { WhoIsOnline } from '@/components/WhoIsOnline'
import { startRealtime } from '@/lib/realtime'
import { usePresenceSignal } from '@/lib/presence'
import { canSee, titleForPath } from '@/nav'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useAuth } from '@/auth/AuthProvider'
import { AppSidebar } from './AppSidebar'
import { SERVER_PATH } from '@/lib/serverPath'
import FirstTimePassword from '@/auth/FirstTimePassword'

export default function AppLayout() {
  const { user, logout, can } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [notes, setNotes] = useState(false)
  const version = user?.app_version ?? ''
  useEffect(() => { if (user?.password_set && firstVisitOfVersion(version)) setNotes(true) }, [user?.password_set, version])
  useEffect(() => startRealtime(), []) // live bell + presence, like the classic pages
  usePresenceSignal()
  // The top bar has no line while the page is at the top; once the page scrolls under it, a thin line keeps the content from looking sliced.
  useEffect(() => {
    const main = document.querySelector('.app-content'), bar = document.querySelector('.app-topbar')
    if (!main || !bar) return
    const on = () => bar.classList.toggle('is-scrolled', main.scrollTop > 2)
    on()
    main.addEventListener('scroll', on, { passive: true })
    return () => main.removeEventListener('scroll', on)
  }, [user])
  useEffect(() => { const t = titleForPath(pathname); document.title = t ? `${t} | HRMS` : 'HRMS' }, [pathname])
  useEffect(() => () => { document.title = 'HRMS' }, [])
  if (!user) return null
  const canSettings = canSee({ label: '', href: '', any: ['settings.view', 'settings.manage_templates', 'settings.manage_email', 'leave.settings', 'settings.geofencing', 'settings.wifi_networks'] }, user)
  const iconBtn = 'hidden size-9 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 md:grid'

  // Links that point inside the React app move without a page reload; SERVER_PATH ones are loaded from Django.
  const onClickCapture = (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    const a = (e.target as HTMLElement).closest('a')
    const href = a?.getAttribute('href')
    // Django may still send /app/... addresses (settings cards), so the old prefix is dropped here.
    if (href?.startsWith('/') && !href.startsWith('//') && !SERVER_PATH.test(href) && !a?.target && !a?.hasAttribute('download')) {
      e.preventDefault()
      navigate(href.replace(/^\/app(?=\/|$)/, '') || '/')
    }
  }

  return (
    <div className="contents" onClickCapture={onClickCapture}>
      <AppShell
        sidebar={
          <AppSidebar user={user} pathname={pathname} onWhatsNew={() => setNotes(true)} logout={() => void logout().then(() => navigate('/login'))} />
        }
      >
        <Topbar>
          <GlobalSearch />
          <div className="flex-1" />
          <div className="flex items-center gap-1 md:gap-2">
            <AddTaskMenu />
            <NotificationBell />
            {can('presence.view_users') && <WhoIsOnline />}
            <Tooltip content="Support & Tickets"><Link to="/tickets" aria-label="Support & Tickets" className={iconBtn}><TicketIcon className="size-5" /></Link></Tooltip>
            {canSettings && <Tooltip content="Settings"><Link to="/settings" aria-label="Settings" className={iconBtn}><CogIcon className="size-5" /></Link></Tooltip>}
            <span aria-hidden className="mx-1 hidden h-6 w-px bg-border md:block" />
            <Link to="/profile" aria-label="My profile" className="hidden items-center gap-3 rounded-lg p-1 pr-2 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 md:flex">
              <Avatar name={user.full_name} src={user.profile_picture ?? undefined} size="sm" />
              <span className="hidden min-w-0 leading-tight xl:block">
                <span className="block max-w-36 truncate text-sm font-semibold">{user.full_name}</span>
                <span className="block max-w-36 truncate text-xs text-muted-foreground">{user.role || 'User'}</span>
              </span>
            </Link>
            <Tooltip content="Log out"><button type="button" aria-label="Log out" className={iconBtn} onClick={() => void logout().then(() => navigate('/login'))}><LogOutIcon className="size-5" /></button></Tooltip>
            {/* On a phone the icons above fold into the avatar menu. */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Account menu" className="rounded-lg p-1 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 md:hidden">
                  <Avatar name={user.full_name} src={user.profile_picture ?? undefined} size="sm" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{user.full_name}<span className="block text-xs font-normal text-muted-foreground">{user.role || 'User'}</span></DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/profile')}><UserIcon /> My profile</DropdownMenuItem>
                {user.employee_id && <DropdownMenuItem onSelect={() => navigate('/dsr/log')}><ClipboardCheckIcon /> Add DSR</DropdownMenuItem>}
                <DropdownMenuItem onSelect={() => navigate('/tickets')}><TicketIcon /> Support &amp; Tickets</DropdownMenuItem>
                {canSettings && <DropdownMenuItem onSelect={() => navigate('/settings')}><CogIcon /> Settings</DropdownMenuItem>}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void logout().then(() => navigate('/login'))}><LogOutIcon /> Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </Topbar>
        <AppContent>
          {/* On very wide screens the page stays a readable width, centred, instead of stretching edge to edge. */}
          <div className="mx-auto w-full max-w-[1680px]"><Breadcrumbs /><ErrorBoundary key={pathname}><Outlet /></ErrorBoundary></div>
        </AppContent>
        {!user.password_set && <FirstTimePassword />}
        <WhatsNew open={notes} onClose={() => setNotes(false)} />
      </AppShell>
    </div>
  )
}
