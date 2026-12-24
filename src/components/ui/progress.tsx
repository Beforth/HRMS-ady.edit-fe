'use client';

import * as ProgressPrimitive from '@radix-ui/react-progress';
import { useChartIn } from './charts';
import { cn } from '@/lib/utils';

const tones = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
};

/** Bar for a value from 0 to 100. Pass `aria-label` (or label it with `aria-labelledby` on a wrapper) so screen readers know what is progressing. */
export function Progress({
  value,
  tone = 'primary',
  className,
  'aria-label': ariaLabel,
}: {
  value: number;
  tone?: keyof typeof tones;
  className?: string;
  'aria-label'?: string;
}) {
  const [ref, on] = useChartIn<HTMLDivElement>();
  return (
    <ProgressPrimitive.Root ref={ref} value={value} aria-label={ariaLabel} className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-secondary', className)}>
      <ProgressPrimitive.Indicator
        className={cn('h-full rounded-full transition-[width] duration-(--dur-medium) ease-out', tones[tone])}
        style={{ width: `${on ? Math.min(100, Math.max(0, value)) : 0}%` }}
      />
    </ProgressPrimitive.Root>
  );
}
