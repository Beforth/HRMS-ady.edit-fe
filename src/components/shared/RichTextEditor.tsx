import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { BoldIcon, Heading2Icon, Heading3Icon, IndentIcon, ItalicIcon, ListIcon, ListOrderedIcon, OutdentIcon, PilcrowIcon, UnderlineIcon } from '@/components/ui/icons'

type Tool = { label: string; icon: React.ReactNode; cmd?: string; block?: string }
const GROUPS: Tool[][] = [
  [{ label: 'Section heading', icon: <Heading2Icon />, block: 'h2' }, { label: 'Sub heading', icon: <Heading3Icon />, block: 'h3' }],
  [{ label: 'Bold', icon: <BoldIcon />, cmd: 'bold' }, { label: 'Italic', icon: <ItalicIcon />, cmd: 'italic' }, { label: 'Underline', icon: <UnderlineIcon />, cmd: 'underline' }],
  [{ label: 'Numbered list', icon: <ListOrderedIcon />, cmd: 'insertOrderedList' }, { label: 'Bullet list', icon: <ListIcon />, cmd: 'insertUnorderedList' },
    { label: 'Outdent', icon: <OutdentIcon />, cmd: 'outdent' }, { label: 'Indent', icon: <IndentIcon />, cmd: 'indent' }],
  [{ label: 'Normal text', icon: <PilcrowIcon />, block: 'p' }],
]

/**
 * Small rich-text box: headings, bold / italic / underline, lists and indent (the same tools as the old policy editor).
 * `html` is only read when the editor first appears, so give it a `key` if the text can be swapped for another record.
 * `onChange` gets the formatted HTML and the plain text. The server cleans the HTML again before saving.
 */
export function RichTextEditor({ html, onChange, id, className }: { html: string; onChange: (html: string, text: string) => void; id?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (box.current) box.current.innerHTML = html }, [])    // eslint-disable-line react-hooks/exhaustive-deps -- set once, then the browser owns the text
  const tell = () => { const el = box.current; if (el) onChange(el.innerHTML.trim(), el.innerText.trim()) }
  const run = (t: Tool) => {
    box.current?.focus()
    if (t.cmd) document.execCommand(t.cmd, false)       // execCommand is old but is what every browser still offers for this, and what the old editor used
    if (t.block) document.execCommand('formatBlock', false, t.block)
    tell()
  }
  return (
    <div className={cn('overflow-hidden rounded-xl border bg-card focus-within:ring-2 focus-within:ring-ring', className)}>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b bg-muted/40 px-2 py-1.5" role="toolbar" aria-label="Formatting">
        {GROUPS.map((g, gi) => (
          <div key={gi} className={cn('flex items-center gap-0.5', gi > 0 && 'ml-1 border-l pl-2')}>
            {g.map((t) => (
              <button key={t.label} type="button" title={t.label} aria-label={t.label} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t)}
                className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[18px]">{t.icon}</button>
            ))}
          </div>
        ))}
      </div>
      <div ref={box} id={id} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" onInput={tell}
        className="min-h-[26rem] px-4 py-3 text-sm leading-6 outline-none [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-bold [&_h3]:mb-1.5 [&_h3]:mt-3.5 [&_h3]:text-[15px] [&_h3]:font-semibold [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1.5 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6" />
    </div>
  )
}
