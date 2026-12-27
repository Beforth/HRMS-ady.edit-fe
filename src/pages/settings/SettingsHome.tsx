import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarPref } from '@/components/SidebarPref'
import { api } from '@/lib/api'

interface CardInfo { key: string; title: string; desc: string; href: string }

const cls = 'rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
// in-app links are caught by the layout and move without a reload; the classic backup page loads normally
const Tile = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} className={cls}>{children}</a>

export default function SettingsHome() {
  const [cards, setCards] = useState<CardInfo[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api<{ cards: CardInfo[] }>('/api/app/settings/').then((r) => setCards(r.cards)).catch((e) => setError(e instanceof Error ? e.message : 'Could not load.')) }, [])
  return (
    <>
      <PageHeader title="Settings" description="Company details, email, and system options." />
      {error && <Alert variant="danger" title={error} />}
      {!cards && !error && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>}
      {cards && cards.length === 0 && <EmptyState title="Nothing to configure." description="Ask an administrator for access to a settings page." />}
      {cards && cards.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((c) => (
            <Tile key={c.key} href={c.href}>
              <Card className="h-full p-4 transition-colors hover:bg-muted/50"><div className="font-medium">{c.title}</div><p className="mt-1 text-sm text-muted-foreground">{c.desc}</p></Card>
            </Tile>
          ))}
        </div>
      )}
      <div className="mt-4"><SidebarPref /></div>
    </>
  )
}
