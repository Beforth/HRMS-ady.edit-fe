import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Same names as the Dialog parts, but drawn as a normal page. The add/edit forms of the old site were pages, not popups,
 * so the form components import these instead of the real Dialog and keep their code unchanged.
 * `open` and `onOpenChange` are accepted and ignored: a page is always "open".
 */
export function Dialog({ children }: { open?: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode }) { return <>{children}</> }
export const DialogContent = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('grid w-full gap-4 rounded-xl border bg-card p-5 shadow-sm', className)}>{children}</div>
)
export const DialogHeader = ({ children }: { children: React.ReactNode }) => <div className="grid gap-1 border-b pb-3">{children}</div>
export const DialogTitle = ({ children }: { children: React.ReactNode }) => <h1 className="text-xl font-semibold tracking-tight">{children}</h1>
export const DialogDescription = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>
export const DialogFooter = ({ children }: { children: React.ReactNode }) => <div className="flex justify-end gap-2 border-t pt-4">{children}</div>
