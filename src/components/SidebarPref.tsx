import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { useSidebar } from '@/components/ui/sidebar'

/** Per-device choice, applied at once (no save button). */
export function SidebarPref() {
  const { autoCompact, setAutoCompact } = useSidebar()
  return (
    <Card className="hidden gap-4 p-5 lg:grid">
      <h2 className="font-semibold">Sidebar</h2>
      <label htmlFor="pref-auto-compact" className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/40">
        <Checkbox id="pref-auto-compact" className="mt-0.5" checked={autoCompact} onCheckedChange={(c) => setAutoCompact(c === true)} />
        <span className="grid"><span className="text-sm font-medium">Auto-compact the sidebar</span><span className="text-xs text-muted-foreground">Stays small. Click it to open; it closes again once you pick a page or click elsewhere. Saved on this device.</span></span>
      </label>
    </Card>
  )
}
