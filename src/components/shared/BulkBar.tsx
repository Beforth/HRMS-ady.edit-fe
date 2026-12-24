import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** The bar that appears above a table once rows are ticked: "N selected", the page's actions as children, and Clear. */
export function BulkBar({ count, onClear, children, className }: { count: number; onClear: () => void; children?: React.ReactNode; className?: string }) {
  if (count === 0) return null
  return (
    <div className={cn('mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-primary/25 bg-primary-soft px-4 py-2.5 text-sm', className)}>
      <span className="font-semibold text-primary">{count} selected</span>
      {children}
      <Button size="sm" variant="ghost" onClick={onClear}>Clear</Button>
    </div>
  )
}
