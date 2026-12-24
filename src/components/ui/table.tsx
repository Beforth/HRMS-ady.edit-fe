import * as React from 'react';
import { cn } from '@/lib/utils';

/** `stickyHead`: for long lists. On wide screens (xl and up) the column names stay at the top while the page scrolls (see `[data-sticky-head]` in index.css). Not for tables that can be wider than the screen. */
export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement> & { wrapperClassName?: string; wrapperStyle?: React.CSSProperties; stickyHead?: boolean }>(
  ({ className, wrapperClassName, wrapperStyle, stickyHead, ...props }, ref) => (
    <div className={cn('relative w-full overflow-x-auto', wrapperClassName)} style={wrapperStyle}>
      <table ref={ref} data-sticky-head={stickyHead || undefined} className={cn('w-full caption-bottom text-[13px]', stickyHead && '[&_thead_th]:sticky [&_thead_th]:top-[-1.5rem] [&_thead_th]:z-10 [&_thead_th]:bg-card [&_thead_th]:shadow-[inset_0_-1px_0_var(--color-border)]', className)} {...props} />
    </div>
  ),
);
Table.displayName = 'Table';

export const TableHeader = ({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className={cn('[&_tr]:border-b', className)} {...props} />
);
export const TableBody = ({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
);
export const TableRow = ({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr
    className={cn('border-b transition-colors hover:bg-muted/70 data-[state=selected]:bg-accent', className)}
    {...props}
  />
);
export const TableHead = ({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    className={cn('h-9 whitespace-nowrap px-4 text-left align-middle text-[11px] font-medium uppercase tracking-wider text-muted-foreground', className)}
    {...props}
  />
);
export const TableCell = ({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn('px-4 py-3 align-middle', className)} {...props} />
);
export const TableFooter = ({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tfoot className={cn('border-t bg-muted/50 font-medium [&_td]:py-2', className)} {...props} />
);
export const TableCaption = ({ className, ...props }: React.HTMLAttributes<HTMLTableCaptionElement>) => (
  <caption className={cn('mt-3 text-xs text-muted-foreground', className)} {...props} />
);
