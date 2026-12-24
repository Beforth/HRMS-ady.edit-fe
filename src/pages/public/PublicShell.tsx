import { Link } from 'react-router-dom'
import { BriefcaseIcon } from '@/components/ui/icons'

export interface Company { name: string; logo: string; website: string; primary: string; secondary: string }

/** Plain branded page for people who are not logged in (careers, candidate forms). No sidebar, no menu. */
export function PublicShell({ company, subtitle = 'Careers', children, wide }: { company: Company | null; subtitle?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="border-b bg-card">
        <div className={`mx-auto flex items-center justify-between gap-3 px-4 py-3 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>
          <Link to="/jobs" className="flex items-center gap-3">
            {company?.logo
              ? <img src={company.logo} alt={company.name} className="h-10 w-auto" />
              : <span className="grid size-10 place-items-center rounded-lg text-white" style={{ background: company?.primary || 'var(--color-primary)' }}><BriefcaseIcon className="size-5" /></span>}
            <span><span className="block text-base font-semibold leading-tight">{company?.name ?? ' '}</span><span className="block text-xs text-muted-foreground">{subtitle}</span></span>
          </Link>
          {company?.website && <a href={company.website} target="_blank" rel="noreferrer" className="text-sm text-muted-foreground hover:text-foreground">Company website ↗</a>}
        </div>
        <div className="h-1" style={{ background: `linear-gradient(90deg, ${company?.primary || '#3B82F6'}, ${company?.secondary || '#1F2937'})` }} />
      </header>
      <main className={`mx-auto px-4 py-8 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>{children}</main>
      <footer className="py-6 text-center text-xs text-muted-foreground">{company?.name}</footer>
    </div>
  )
}

export interface JobCard {
  slug: string; title: string; department: string; designation: string; category: string; location: string; remote_work: boolean; employment_type: string
  experience_level: string; experience: string; salary: string; skills: string[]; summary: string; posted_on: string; deadline: string; applications: number; featured: boolean
}

/** "3 days ago" style, from an ISO time. */
export function ago(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days} days ago`
  const m = Math.floor(days / 30)
  return m < 12 ? `${m} month${m > 1 ? 's' : ''} ago` : `${Math.floor(m / 12)} year${m >= 24 ? 's' : ''} ago`
}
