import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon, XIcon } from '@/components/ui/icons'
import { Tooltip } from '@/components/ui/tooltip'

const typing = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.('input,textarea,select,[contenteditable],[role=listbox],[role=combobox],[role=menu]')

/**
 * A panel on the right that shows one row of the list beside it, so the list keeps its filters, page and scroll.
 * Up/Down (or J/K) move to the next/previous row, Esc closes. On wide screens the list makes room for it (`.peek-open` in index.css);
 * on smaller screens it covers the list. `fullHref` adds an "open as a full page" button.
 */
export function PeekPanel({ open, label, position, onClose, onPrev, onNext, fullHref, children }: {
  open: boolean
  label: string
  /** "3 of 10" */
  position?: string
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
  fullHref?: string
  children: React.ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const main = document.querySelector('.app-content')
    main?.classList.add('peek-open')
    return () => main?.classList.remove('peek-open')
  }, [open])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role=dialog]')) return
      if (e.key === 'Escape') { onClose(); return }
      if (typing(e.target)) return
      if ((e.key === 'ArrowDown' || e.key === 'j') && onNext) { e.preventDefault(); onNext() }
      if ((e.key === 'ArrowUp' || e.key === 'k') && onPrev) { e.preventDefault(); onPrev() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, onPrev, onNext])

  if (!open) return null
  const btn = 'grid size-8 place-items-center rounded-md text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-40'
  return (
    <aside aria-label={label} className="print-hide fixed bottom-0 right-0 top-14 z-30 flex w-full max-w-[30rem] flex-col border-l bg-background shadow-[-12px_0_32px_-16px_rgb(0_0_0/0.25)] animate-in">
      <div className="flex h-12 shrink-0 items-center gap-1 border-b px-3">
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{label}</span>
        {position && <span className="mr-1 text-xs text-muted-foreground">{position}</span>}
        <Tooltip content="Previous (↑)"><button type="button" className={btn} onClick={onPrev} disabled={!onPrev} aria-label="Previous"><ChevronUpIcon className="size-4" /></button></Tooltip>
        <Tooltip content="Next (↓)"><button type="button" className={btn} onClick={onNext} disabled={!onNext} aria-label="Next"><ChevronDownIcon className="size-4" /></button></Tooltip>
        {fullHref && <Tooltip content="Open as a page"><Link to={fullHref} className={btn} aria-label="Open as a page"><ExternalLinkIcon className="size-4" /></Link></Tooltip>}
        <Tooltip content="Close (Esc)"><button type="button" className={btn} onClick={onClose} aria-label="Close"><XIcon className="size-4" /></button></Tooltip>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
    </aside>
  )
}
