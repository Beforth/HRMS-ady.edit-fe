import { cn } from '@/lib/utils'

/** A card that opens and closes: a title line, and the details under it. Use for "How it works" / rarely-needed blocks. */
export function Disclosure({ title, children, className }: { title: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <details className={cn('group rounded-xl border bg-card p-4 shadow-sm', className)}>
      <summary className="cursor-pointer list-none text-sm font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
        <span className="mr-2 inline-block text-muted-foreground transition-transform group-open:rotate-90">›</span>{title}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  )
}
