'use client';

import * as React from 'react';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { useStretch } from './motion-hooks';
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
}

export function Segmented<T extends string>({
  value,
  onValueChange,
  options,
  className,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentedOption<T>[];
  className?: string;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const { edge, style } = useStretch(root, (el) => el.querySelector<HTMLElement>(':scope > [data-state="on"]'));
  return (
    <ToggleGroup.Root
      ref={root}
      type="single"
      value={value}
      onValueChange={(v) => v && onValueChange(v as T)}
      className={cn('relative inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border bg-card p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}
    >
      {edge && <span aria-hidden className="pointer-events-none absolute rounded-lg bg-primary shadow-sm motion-reduce:!transition-none" style={{ ...style, top: edge.top, height: edge.height }} />}
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          className={cn(edge && 'data-[state=on]:!bg-transparent data-[state=on]:!shadow-none', "relative inline-flex h-9 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-lg px-4 text-sm font-medium text-muted-foreground outline-none transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-sm data-[state=on]:[&_.text-muted-foreground]:text-primary-foreground/80 [&_svg]:size-4")}
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
