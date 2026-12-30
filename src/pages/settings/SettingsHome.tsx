import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { SidebarPref } from '@/components/SidebarPref'
import {
  Building2Icon, BuildingIcon, CalendarDaysIcon, ChevronRightIcon, DatabaseIcon, HashIcon, LayoutGridIcon, MailIcon, MailOpenIcon, MapPinIcon, ServerIcon, SettingsIcon, WebhookIcon, UserMinusIcon, WifiIcon,
} from '@/components/ui/icons'
import { api } from '@/lib/api'

/** Icon and colour per card key sent by the server; a new key gets the cog. */
const LOOK: Record<string, [typeof MailIcon, string]> = {
  company: [BuildingIcon, 'text-primary'], email: [MailIcon, 'text-info'], companies: [Building2Icon, 'text-primary'],
  resignation: [UserMinusIcon, 'text-destructive'], geofence: [MapPinIcon, 'text-success'], wifi: [WifiIcon, 'text-success'],
  leave: [CalendarDaysIcon, 'text-warning'], templates: [MailOpenIcon, 'text-info'], backup: [DatabaseIcon, 'text-warning'],
  intranet: [LayoutGridIcon, 'text-primary'], servers: [ServerIcon, 'text-info'], numbering: [HashIcon, 'text-success'], webhooks: [WebhookIcon, 'text-primary'],
}

interface CardInfo { key: string; title: string; desc: string; href: string }

const cls = 'group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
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
          {cards.map((c) => {
            const [Icon, tone] = LOOK[c.key] ?? [SettingsIcon, 'text-primary']
            return (
              <Tile key={c.key} href={c.href}>
                <Card className="flex h-full items-center gap-3.5 p-4 transition-colors group-hover:border-primary/40 group-hover:bg-primary-soft">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-lg bg-current/10 ${tone}`}><Icon className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug">{c.title}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{c.desc}</span>
                  </span>
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </Card>
              </Tile>
            )
          })}
        </div>
      )}
      <div className="mt-4"><SidebarPref /></div>
    </>
  )
}
