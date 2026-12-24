import { Segmented } from '@/components/ui/segmented'
import type { DsrHistory } from './types'

export function DsrTabs({ tabs, value, onChange }: { tabs: DsrHistory['tabs']; value: string; onChange: (key: string) => void }) {
  if (tabs.length < 2) return null
  return (
    <div className="mb-3 overflow-x-auto">
      <Segmented value={value} onValueChange={onChange}
        options={tabs.map((t) => ({ value: t.key, label: <>{t.label} <span className="text-muted-foreground">{t.count}</span></> }))} />
    </div>
  )
}
