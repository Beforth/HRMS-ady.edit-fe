import * as React from 'react';
import { cn } from '@/lib/utils';
import { useLocation } from 'react-router-dom';
import { sectionForPath, type IconType } from '@/nav';
import { SidebarProvider, SidebarTrigger } from './sidebar';

/**
 * Page frame: sidebar on the left, topbar and scrolling content on the right.
 * It fills its parent's height, so give the parent one (h-screen for a full app).
 */
export function AppShell({
  sidebar,
  children,
  className,
  defaultCollapsed,
}: {
  sidebar: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  defaultCollapsed?: boolean;
}) {
  return (
    <SidebarProvider defaultCollapsed={defaultCollapsed}>
      <div className={cn('app-frame flex h-dvh w-full overflow-hidden text-foreground', className)}>
        {sidebar}
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </SidebarProvider>
  );
}

/** Sticky top bar. Starts with the sidebar toggle, then your children. */
export function Topbar({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <header className={cn('app-topbar z-30 flex h-14 shrink-0 items-center gap-3 px-4 sm:px-6', className)}>
      <SidebarTrigger />
      {children}
    </header>
  );
}

export const AppContent = ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
  <main className={cn('app-content min-h-0 flex-1 overflow-y-auto p-4 sm:p-6', className)} {...props} />
);

export function PageHeader({
  title,
  description,
  actions,
  className,
  icon,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  /** Overrides the icon picked from the page's menu entry. */
  icon?: IconType;
}) {
  const { pathname } = useLocation();
  const found = sectionForPath(pathname);
  const Icon = icon ?? found.icon;
  return (
    <div className={cn('mb-5 flex flex-wrap items-end justify-between gap-3', className)}>
      <div className="flex items-center gap-3">
        {Icon && <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-5', found.tone.tile)}><Icon /></span>}
        <div className="grid gap-1">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
