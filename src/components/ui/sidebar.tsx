'use client';

import * as React from 'react';
import { ChevronRightIcon, PanelLeftIcon } from './icons';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTitle } from './dialog';
import { Tooltip, TooltipProvider } from './tooltip';

interface SidebarState {
  /** Icon-only rail on desktop. */
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  /** Slide-over menu below the lg breakpoint. */
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  isDesktop: boolean;
  /** Stays a rail; a click opens it, choosing a page or clicking away closes it again. */
  autoCompact: boolean;
  setAutoCompact: (v: boolean) => void;
}
const Ctx = React.createContext<SidebarState | null>(null);

export function useSidebar() {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error('Sidebar parts must be used inside <SidebarProvider>');
  return ctx;
}

function useIsDesktop() {
  const q = '(min-width: 1024px)';
  return React.useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(q);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(q).matches,
    () => true,
  );
}

export function SidebarProvider({ children, defaultCollapsed = false }: { children: React.ReactNode; defaultCollapsed?: boolean }) {
  // Starts as an icon rail on small laptops (under 1440px wide) so the page keeps its room; once someone toggles it, their choice is remembered.
  const [savedCollapsed, setSavedCollapsed] = React.useState(() => {
    try { const saved = localStorage.getItem('sidebar-collapsed'); if (saved !== null) return saved === '1'; } catch { /* private mode */ }
    return defaultCollapsed || window.innerWidth < 1440;
  });
  const [autoCompact, setAutoState] = React.useState(() => {
    try { return localStorage.getItem('sidebar-auto-compact') === '1'; } catch { return false; }
  });
  const [open, setOpen] = React.useState(false);
  const collapsed = autoCompact ? !open : savedCollapsed;
  const setCollapsed = React.useCallback((v: boolean) => {
    if (autoCompact) return setOpen(!v);
    setSavedCollapsed(v);
    try { localStorage.setItem('sidebar-collapsed', v ? '1' : '0'); } catch { /* private mode */ }
  }, [autoCompact]);
  const setAutoCompact = React.useCallback((v: boolean) => {
    setAutoState(v);
    setOpen(false);
    try { localStorage.setItem('sidebar-auto-compact', v ? '1' : '0'); } catch { /* private mode */ }
  }, []);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const isDesktop = useIsDesktop();
  const value = React.useMemo(() => ({ collapsed, setCollapsed, mobileOpen, setMobileOpen, isDesktop, autoCompact, setAutoCompact }), [collapsed, setCollapsed, mobileOpen, isDesktop, autoCompact, setAutoCompact]);
  return (
    <Ctx.Provider value={value}>
      <TooltipProvider delayDuration={100}>{children}</TooltipProvider>
    </Ctx.Provider>
  );
}

/** Collapses the rail on desktop and opens the slide-over on mobile. */
export function SidebarTrigger({ className }: { className?: string }) {
  const { collapsed, setCollapsed, setMobileOpen, isDesktop } = useSidebar();
  return (
    <button
      type="button"
      aria-label="Toggle sidebar"
      onClick={() => (isDesktop ? setCollapsed(!collapsed) : setMobileOpen(true))}
      className={cn('grid size-8 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40', className)}
    >
      <PanelLeftIcon className="size-4" />
    </button>
  );
}

export function Sidebar({ children, className }: { children: React.ReactNode; className?: string }) {
  const state = useSidebar();
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen, isDesktop, autoCompact } = state;
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (!autoCompact || collapsed) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!ref.current?.contains(t) && !t.closest('[role="menu"]')) setCollapsed(true);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [autoCompact, collapsed, setCollapsed]);
  return (
    <>
      <aside
        ref={ref}
        data-collapsed={collapsed}
        onClick={(e) => {
          if (!autoCompact) return;
          const t = e.target as Element;
          if (!e.currentTarget.contains(t)) return;
          if (!collapsed) { if (t.closest('a')) setCollapsed(true); }
          else if (!t.closest('a,button')) setCollapsed(false);
        }}
        className={cn(
          'hidden shrink-0 flex-col overflow-hidden rounded-2xl border bg-card/85 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] backdrop-blur-xl transition-[width] duration-(--dur-base) ease-out lg:m-3 lg:mr-0 lg:flex',
          collapsed ? 'w-[3.75rem]' : 'w-64',
          className,
        )}
      >
        {children}
      </aside>
      <Sheet open={mobileOpen && !isDesktop} onOpenChange={setMobileOpen}>
        <SheetContent side="left" aria-describedby={undefined} className="w-64 max-w-[16rem] gap-0 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {/* The slide-over is always expanded, whatever the desktop rail is doing. */}
          <Ctx.Provider value={{ ...state, collapsed: false }}>
            <div className="flex h-full flex-col" onClick={(e) => (e.target as HTMLElement).closest('a,button[data-nav]') && setMobileOpen(false)}>
              {children}
            </div>
          </Ctx.Provider>
        </SheetContent>
      </Sheet>
    </>
  );
}

export const SidebarHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex min-h-14 shrink-0 items-center gap-2.5 border-b px-4', className)} {...props} />
);

export const SidebarContent = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <nav className={cn('grid flex-1 content-start gap-1 overflow-y-auto p-3', className)} {...props} />
);

export const SidebarFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('shrink-0 border-t p-2.5', className)} {...props} />
);

export function SidebarGroup({ label, children }: { label?: string; children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  return (
    <div className="grid gap-0.5">
      {label &&
        (collapsed ? (
          <span className="mx-auto mb-1 h-px w-5 bg-border" />
        ) : (
          <p className="mb-1 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">{label}</p>
        ))}
      {children}
    </div>
  );
}

export interface SidebarSubItem {
  label: string;
  icon?: React.ReactNode;
  href?: string;
  active?: boolean;
  /** Count shown on the right (the red "new things" number). */
  badge?: number;
  onClick?: () => void;
}

/** A thin line between blocks of links. */
export function SidebarDivider() {
  const { collapsed } = useSidebar();
  return <div role="separator" className={cn('my-1 h-px bg-border/70', collapsed ? 'mx-3' : 'mx-3')} />;
}

/** The red number: "3 new things here". */
export function CountPill({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return <span className={cn('inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-destructive px-1 text-[10.5px] font-bold leading-none text-white shadow-sm', className)}>{n > 99 ? '99+' : n}</span>;
}

export interface SidebarItemProps {
  icon?: React.ReactNode;
  label: string;
  href?: string;
  active?: boolean;
  /** Red count shown on the right, or as a dot when collapsed. */
  badge?: number;
  /** Colour of the icon while the row is not selected, e.g. `text-violet-600`. */
  iconClass?: string;
  onClick?: () => void;
  /** Nested links. Makes the item expandable. */
  items?: SidebarSubItem[];
}

const row =
  'relative flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:size-[18px] [&_svg]:shrink-0';
const rowTone = (active?: boolean) =>
  active
    ? 'bg-primary font-semibold text-primary-foreground shadow-sm'
    : 'text-foreground/75 hover:bg-secondary hover:text-foreground';

export function SidebarItem({ icon, label, href, active, badge, iconClass, onClick, items }: SidebarItemProps) {
  const { collapsed, setCollapsed } = useSidebar();
  const childActive = items?.some((i) => i.active);
  const [open, setOpen] = React.useState(!!childActive);
  const Tag = href ? 'a' : 'button';

  const inner = (
    <Tag
      {...(href ? { href } : { type: 'button' as const })}
      data-nav={!items ? '' : undefined}
      aria-current={active ? 'page' : undefined}
      aria-expanded={items ? open && !collapsed : undefined}
      onClick={() => {
        if (items) {
          if (collapsed) setCollapsed(false);
          setOpen(collapsed ? true : !open);
        }
        onClick?.();
      }}
      className={cn(row, rowTone(active || (collapsed && childActive)), collapsed && 'relative mx-auto size-9 justify-center px-0')}
    >
      <span className={cn('grid shrink-0 place-items-center', !(active || (collapsed && childActive)) && iconClass)}>{icon}</span>
      {collapsed ? (
        <>
          <span className="sr-only">{label}</span>
          {!!badge && <span className="absolute right-1 top-1 size-2 rounded-full bg-destructive ring-2 ring-card" />}
        </>
      ) : (
        <>
          <span className="flex-1 truncate text-left">{label}</span>
          {items ? (!!badge && !open && <span aria-label={`${badge} new`} className="size-2 shrink-0 rounded-full bg-destructive" />) : <CountPill n={badge ?? 0} />}
          {items && <ChevronRightIcon className={cn('!size-3.5 text-muted-foreground transition-transform duration-200', open && 'rotate-90')} />}
        </>
      )}
    </Tag>
  );

  return (
    <div>
      {collapsed ? <Tooltip content={label} side="right">{inner}</Tooltip> : inner}
      {items && open && !collapsed && (
        <div className="ml-[1.4rem] mt-0.5 grid gap-0.5 border-l border-border/80 py-0.5 pl-2.5">
          {items.map((s) => {
            const SubTag = s.href ? 'a' : 'button';
            return (
              <SubTag
                key={s.label}
                {...(s.href ? { href: s.href } : { type: 'button' as const })}
                data-nav=""
                aria-current={s.active ? 'page' : undefined}
                onClick={s.onClick}
                className={cn('flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:size-4 [&_svg]:shrink-0', s.active ? 'bg-primary/10 font-semibold text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}
              >
                {s.icon}
                <span className="flex-1 truncate">{s.label}</span>
                <CountPill n={s.badge ?? 0} className="h-4 min-w-4 text-[10px]" />
              </SubTag>
            );
          })}
        </div>
      )}
    </div>
  );
}
