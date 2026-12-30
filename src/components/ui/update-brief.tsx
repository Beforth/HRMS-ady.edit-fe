'use client';

import * as React from 'react';
import { ChangelogText } from './changelog';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import { XIcon } from './icons';
import { cn } from '@/lib/utils';

export interface UpdateSection {
  icon?: React.ReactNode;
  title: string;
  /** The one thing to know first, in a tinted box. `code` goes between backticks. */
  note?: React.ReactNode;
  /** `title` is the bold start, `text` explains it. */
  items?: { title: string; text?: string }[];
}
export interface UpdateRelease {
  version: string;
  date: string;
  title?: string;
  sections: UpdateSection[];
}
export interface UpdateBriefProps {
  title?: string;
  description?: string;
  /** The newest first. */
  releases: UpdateRelease[];
  /** Called when the reader gets near the end. Add older releases to `releases`; leave it out when there are no more. */
  onMore?: () => void;
  /** Shows a close button. */
  onClose?: () => void;
  className?: string;
  /** Shown under the releases: a loading skeleton or an error. */
  children?: React.ReactNode;
}

/** What is new, version by version, in a panel that scrolls. The version you are reading stays at the top. For a popup use UpdateBriefDialog. */
export function UpdateBrief({ title = "What's new", description = 'Newest first', releases, onMore, onClose, className, children }: UpdateBriefProps) {
  const box = React.useRef<HTMLDivElement>(null);
  const end = React.useRef<HTMLParagraphElement>(null);
  const more = React.useRef(onMore);
  React.useEffect(() => { more.current = onMore; });
  const canLoad = !!onMore;
  React.useEffect(() => {
    if (!canLoad || !end.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { io.disconnect(); more.current?.(); } }, { root: box.current, rootMargin: '200px' });
    io.observe(end.current);
    return () => io.disconnect();
  }, [canLoad, releases.length]); // once for each batch

  return (
    <section aria-label={title} className={cn('flex max-h-[min(44rem,85vh)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border bg-card text-start', className)}>
      <header className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-8 sm:py-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {onClose && (
          <button type="button" aria-label="Close" onClick={onClose} className="-me-2 grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"><XIcon className="size-5" /></button>
        )}
      </header>
      <div ref={box} tabIndex={0} role="region" aria-label="Versions" className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40">
        {releases.map((r) => (
          <article key={r.version} className="border-b pb-8 last:border-b-0">
            <div className="sticky top-0 z-10 flex items-baseline justify-between gap-4 bg-card px-5 pb-2 pt-5 sm:px-8">
              <h3 className="text-2xl font-semibold tracking-tight">{r.version}</h3>
              <time className="text-sm text-muted-foreground">{r.date}</time>
            </div>
            <div className="px-5 sm:px-8">
              {r.title && <p className="text-base text-muted-foreground">{r.title}</p>}
              {r.sections.map((s, i) => (
                <section key={i} className="mt-7">
                  <h4 className="flex items-center gap-2.5 text-base font-semibold text-primary [&_svg]:size-5 [&_svg]:shrink-0">{s.icon}{s.title}</h4>
                  {s.note && <div className="mt-3 rounded-lg bg-primary/5 px-4 py-3 text-[15px] leading-relaxed"><ChangelogText>{s.note}</ChangelogText></div>}
                  {!!s.items?.length && (
                    <ul className="mt-3 grid list-disc gap-3 ps-5 marker:text-muted-foreground/60">
                      {s.items.map((x, j) => (
                        <li key={j} className="ps-1 text-[15px] leading-relaxed text-muted-foreground">
                          {x.title && <strong className="font-semibold text-foreground">{x.title}</strong>}{x.text && <> <ChangelogText>{x.text}</ChangelogText></>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </article>
        ))}
        {children && <div className="px-5 py-6 sm:px-8">{children}</div>}
        {onMore && <p ref={end} className="pb-6 text-center text-sm text-muted-foreground">Loading older versions</p>}
      </div>
    </section>
  );
}

/** The same thing as a popup over your app. */
export function UpdateBriefDialog({ open, onOpenChange, ...props }: Omit<UpdateBriefProps, 'onClose'> & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-w-4xl gap-0 border-0 bg-transparent p-0 shadow-none [&>button]:hidden">
        <DialogTitle className="sr-only">{props.title ?? "What's new"}</DialogTitle>
        <UpdateBrief {...props} onClose={() => onOpenChange(false)} className={cn('shadow-xl', props.className)} />
      </DialogContent>
    </Dialog>
  );
}
