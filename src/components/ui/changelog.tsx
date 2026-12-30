import * as React from 'react';
import { cn } from '@/lib/utils';

export type ChangelogKind = 'new' | 'improved' | 'fixed' | 'removed';
export interface ChangelogChange {
  type: ChangelogKind;
  /** Plain text can hold `code` between backticks, and "Label: details" gets a bold label. */
  text: React.ReactNode;
}
export interface ChangelogRelease {
  version: string;
  date: string;
  title?: string;
  /** One or two sentences under the title: what this release is for. */
  summary?: React.ReactNode;
  /** A picture, a video or a working piece of the thing that is new. */
  media?: React.ReactNode;
  changes: ChangelogChange[];
  /** Under the changes: who made it, a link to read more, a command. */
  footer?: React.ReactNode;
}

const KINDS: ChangelogKind[] = ['new', 'improved', 'fixed', 'removed'];
const NAMES = { new: 'New', improved: 'Improved', fixed: 'Fixed', removed: 'Removed' };
const tone = { new: 'text-success', improved: 'text-info', fixed: 'text-warning', removed: 'text-destructive' } as const;

/** Text between backticks as code, and "Label: details" with a bold label, so a long list can be skimmed. */
export function ChangelogText({ children }: { children: React.ReactNode }) {
  if (typeof children !== 'string') return <>{children}</>;
  const lead = /^([^:.`]{3,48}):\s/.exec(children);
  const rest = lead ? children.slice(lead[0].length) : children;
  return (
    <>
      {lead && <strong className="font-semibold text-foreground">{lead[1]}: </strong>}
      {rest.split('`').map((t, i) => (i % 2 ? <code key={i} className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.86em]">{t}</code> : t))}
    </>
  );
}

export interface ChangelogProps {
  releases: ChangelogRelease[];
  /** The last version this person has read. Newer ones get a filled dot, and a line marks where they left off. */
  seen?: string;
  seenLabel?: string;
  /** The version called latest. The first one, unless you show a part of the list. */
  latest?: string;
  latestLabel?: string;
  /** Your own words for the kinds, or another language. */
  labels?: Partial<Record<ChangelogKind, string>>;
  /** Makes each version a link to itself (`#v1.4.0`), so one release can be shared. */
  anchors?: boolean;
  className?: string;
}

/**
 * Release notes. The version and date stay beside a release while you read it, with room for a picture, and changes are grouped by kind.
 * It follows the width it is given, so it fits a page or a narrow "What's new" panel. Under a fixed header, set `--changelog-top`.
 */
export function Changelog({ releases, seen, seenLabel = 'You have read everything below', latest = releases[0]?.version, latestLabel = 'Latest', labels, anchors, className }: ChangelogProps) {
  const read = seen ? releases.findIndex((r) => r.version === seen) : -1;
  return (
    <div className={cn('@container w-full', className)}>
      <ol>
        {releases.map((r, i) => {
          const fresh = read < 0 ? r.version === latest : i < read;
          const version = 'font-mono text-[15px] font-semibold';
          return (
            <React.Fragment key={r.version}>
              {i === read && i > 0 && (
                <li className="mb-10 flex items-center gap-3 text-[13px] font-medium text-primary before:h-px before:flex-1 before:bg-primary/40 after:h-px after:flex-1 after:bg-primary/40">{seenLabel}</li>
              )}
              <li id={anchors ? `v${r.version}` : undefined} className="group/release scroll-mt-(--changelog-top,1.5rem) @xl:grid @xl:grid-cols-[6.5rem_minmax(0,1fr)]">
                <div className="flex items-baseline gap-x-2.5 self-start @xl:sticky @xl:top-(--changelog-top,1.5rem) @xl:block @xl:pb-6">
                  {anchors ? <a href={`#v${r.version}`} aria-label={`Link to version ${r.version}`} className={cn(version, 'rounded outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50')}>{r.version}</a> : <span className={version}>{r.version}</span>}
                  <p className="text-[13px] text-muted-foreground"><time>{r.date}</time></p>
                  {r.version === latest && <p className="text-[13px] font-medium text-primary">{latestLabel}</p>}
                </div>
                <div className="relative min-w-0 pb-12 group-last/release:pb-0 @max-xl:pt-1.5 @xl:border-s @xl:ps-8">
                  <span aria-hidden className={cn('absolute -start-[5px] top-2 hidden size-[9px] rounded-full ring-4 ring-background @xl:block', fresh ? 'bg-primary' : 'bg-muted-foreground/40')} />
                  <h3 className={cn('text-balance text-xl font-semibold leading-snug tracking-tight @2xl:text-2xl @2xl:leading-tight', !r.title && 'sr-only')}>{r.title ?? `Version ${r.version}`}</h3>
                  {r.summary && <p className="mt-2 text-pretty text-[15px] leading-relaxed text-muted-foreground">{r.summary}</p>}
                  {r.media && <div className="mt-5">{r.media}</div>}
                  <div className={cn('grid gap-5', (r.title || r.summary || r.media) && 'mt-5')}>
                    {KINDS.map((k) => {
                      const group = r.changes.filter((c) => c.type === k);
                      const name = labels?.[k] ?? NAMES[k];
                      return group.length > 0 && (
                        <section key={k} aria-label={`${name}, ${r.version}`} className="grid gap-x-3 gap-y-1 @xl:grid-cols-[4.75rem_minmax(0,1fr)]">
                          <h4 className={cn('text-sm font-semibold leading-6', tone[k])}>{name}</h4>
                          <ul className="grid gap-3">
                            {group.map((c, j) => <li key={j} className="text-[15px] leading-6 text-foreground/90 [overflow-wrap:anywhere]"><ChangelogText>{c.text}</ChangelogText></li>)}
                          </ul>
                        </section>
                      );
                    })}
                  </div>
                  {r.footer && <div className="mt-5 text-sm">{r.footer}</div>}
                </div>
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </div>
  );
}
