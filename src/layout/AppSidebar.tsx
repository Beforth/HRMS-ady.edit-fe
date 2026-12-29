import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import {
  BriefcaseIcon, CalendarIcon, ChevronDownIcon, ChevronsUpDownIcon, ClockIcon, DownloadIcon, HomeIcon, LifeBuoyIcon, LogOutIcon, PieChartIcon, SettingsIcon,
  ShieldIcon, UserIcon, UserPlusIcon, UsersIcon, WorkflowIcon,
} from '@/components/ui/icons'
import { Sidebar, SidebarContent, SidebarDivider, SidebarFooter, SidebarHeader, SidebarItem, useSidebar } from '@/components/ui/sidebar'
import { StatusDot } from '@/components/ui/status-dot'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { useMenuCounts } from '@/lib/menuCounts'
import { MENU_KEY, NAV_ICONS, REPORTS, SECTION_TONES, SUPPORT, canSee, visibleGroups, type NavGroup, SETTINGS } from '@/nav'
import type { Me } from '@/auth/AuthProvider'

const groupIcon: Record<string, React.ReactNode> = {
  employees: <UsersIcon />, lifecycle: <UserPlusIcon />, time: <CalendarIcon />, work: <WorkflowIcon />, admin: <ShieldIcon />,
}

/** A React page is highlighted when it is the longest sidebar link that matches the current path. */
const makeIsActive = (pathname: string) => (href: string, items: { href: string }[]) => {
  const mine = (h: string) => pathname === h || pathname.startsWith(h + '/')
  if (!mine(href)) return false
  return !items.some((o) => o.href.length > href.length && mine(o.href))
}

/** Current time and date, refreshed every 20 s. */
function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 20_000); return () => clearInterval(t) }, [])
  return {
    time: now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase(),
    date: now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  }
}

function Brand({ user, unreadNotes, onWhatsNew }: { user: Me; unreadNotes: boolean; onWhatsNew: () => void }) {
  const { collapsed } = useSidebar()
  const apps = user.intranet_apps ?? []
  const name = <span className="text-[19px] font-bold tracking-tight">HRMS</span>
  const chip = (
    <Tooltip content="What's new">
      <button type="button" onClick={onWhatsNew} className="relative rounded-md border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[11px] font-bold text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring/40">{user.app_version}{unreadNotes && <><StatusDot tone="info" className="absolute -right-1 -top-1 rounded-full ring-2 ring-background" /><span className="sr-only"> (new, not read yet)</span></>}</button>
    </Tooltip>
  )
  return (
    <SidebarHeader className={collapsed ? 'flex-col justify-center gap-1.5 px-1 py-2.5' : 'h-16 gap-2.5 py-0'}>
      <a href="/" className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40"><img src="/static/aureole-logo.png" alt="Aureole" className={collapsed ? 'h-10 w-auto max-w-full object-contain' : 'h-10 w-auto'} /></a>
      {collapsed ? chip : (
        <>
          {apps.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Switch app" className="group flex items-center gap-1.5 rounded-lg px-2 py-1.5 outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=open]:bg-secondary">
                  {name}<ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {apps.map((a) => (
                  <DropdownMenuItem key={a.id} asChild>
                    <a href={a.launch_url} target="_blank" rel="noopener noreferrer" className="gap-2.5 py-2">
                      {a.icon
                        ? <img src={a.icon} alt="" className="size-6 rounded-md object-cover" />
                        : <span className="grid size-6 place-items-center rounded-md text-[11px] font-bold" style={{ background: a.bg, color: a.fg }}>{a.name.slice(0, 1).toUpperCase()}</span>}
                      <span className="truncate text-sm font-medium">{a.name}</span>
                    </a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : <span className="px-1">{name}</span>}
          <span className="ml-auto">{chip}</span>
        </>
      )}
    </SidebarHeader>
  )
}

function UserCard({ user, logout }: { user: Me; logout: () => void }) {
  const { collapsed } = useSidebar()
  const navigate = useNavigate()
  const clock = useClock()
  const canSettings = canSee({ label: '', href: '', any: SETTINGS }, user)
  return (
    <SidebarFooter className="grid gap-2 p-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="Account menu" className={cn('group flex w-full items-center gap-2.5 rounded-2xl border bg-muted/40 p-2 text-left outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=open]:bg-secondary', collapsed && 'justify-center border-transparent bg-transparent p-0.5')}>
            <span className="relative shrink-0">
              <Avatar name={user.full_name} src={user.profile_picture ?? undefined} size={collapsed ? 'sm' : 'md'} />
              <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-success" />
            </span>
            {!collapsed && (
              <>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate text-[13.5px] font-semibold leading-none">{user.full_name}</span>
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary">{user.role}</span>
                    <Tooltip content={clock.date}><span className="flex shrink-0 items-center gap-1 text-[11px] font-medium leading-none text-muted-foreground"><ClockIcon className="size-3" />{clock.time}</span></Tooltip>
                  </span>
                </span>
                <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" />
              </>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-56">
          <DropdownMenuItem onSelect={() => navigate('/profile')}><UserIcon /> My Profile</DropdownMenuItem>
          {canSettings && <DropdownMenuItem onSelect={() => navigate('/settings')}><SettingsIcon /> Settings</DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => navigate('/tickets')}><LifeBuoyIcon /> Support &amp; Tickets</DropdownMenuItem>
          <DropdownMenuItem asChild><a href="/pwa/download/"><DownloadIcon /> Download App</a></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={logout}><LogOutIcon /> Logout</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {!collapsed && <p className="text-center text-[11px] text-muted-foreground">Powered by <strong className="font-semibold text-foreground/70">BeForth</strong></p>}
    </SidebarFooter>
  )
}

export function AppSidebar({ user, pathname, unreadNotes, onWhatsNew, logout }: { user: Me; pathname: string; unreadNotes: boolean; onWhatsNew: () => void; logout: () => void }) {
  const counts = useMenuCounts()
  const isActive = makeIsActive(pathname)
  const groups = useMemo(() => visibleGroups(user), [user])
  const byKey = (k: string) => groups.find((g) => g.key === k)
  const count = (href: string) => counts[MENU_KEY[href] ?? ''] ?? 0
  const groupCount = (g: NavGroup) => [...new Set(g.items.map((i) => MENU_KEY[i.href]).filter(Boolean))].reduce((n, k) => n + (counts[k] ?? 0), 0)
  const Group = ({ k }: { k: string }) => {
    const g = byKey(k)
    if (!g) return null
    const tone = SECTION_TONES[g.key]?.text
    return (
      <SidebarItem icon={groupIcon[g.key] ?? <BriefcaseIcon />} iconClass={tone} label={g.label} badge={groupCount(g)}
        items={g.items.map((i) => { const Icon = NAV_ICONS[i.href]; return { label: i.label, href: i.href, badge: count(i.href), active: isActive(i.href, g.items), icon: Icon ? <Icon className={tone} /> : undefined } })} />
    )
  }
  const single = (leaf: { label: string; href: string; any?: string[] }, icon: React.ReactNode, tone: string) =>
    canSee(leaf, user) ? <SidebarItem icon={icon} iconClass={tone} label={leaf.label} href={leaf.href} badge={count(leaf.href)} active={pathname === leaf.href || pathname.startsWith(leaf.href + '/')} /> : null
  return (
    <Sidebar>
      <Brand user={user} unreadNotes={unreadNotes} onWhatsNew={onWhatsNew} />
      <SidebarContent>
        <SidebarItem icon={<HomeIcon />} iconClass="text-primary" label="Dashboard" href="/" active={pathname === '/'} />
        <Group k="employees" /><Group k="lifecycle" /><Group k="time" />
        <SidebarDivider />
        <Group k="work" />
        {single(REPORTS, <PieChartIcon />, SECTION_TONES.reports.text)}
        {single(SUPPORT, <LifeBuoyIcon />, SECTION_TONES.other.text)}
        <SidebarDivider />
        <Group k="admin" />
      </SidebarContent>
      <UserCard user={user} logout={logout} />
    </Sidebar>
  )
}
