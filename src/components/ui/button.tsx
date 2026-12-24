'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import {
  ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, CheckIcon, CopyIcon, DownloadIcon, EditIcon, EyeIcon, KeyIcon, LoaderIcon, LogInIcon, LogOutIcon, PlusIcon, PrinterIcon,
  RefreshIcon, SaveIcon, SearchIcon, SendIcon, TrashIcon, UploadIcon, UserPlusIcon, XCircleIcon,
} from './icons';
import { cn } from '@/lib/utils';
import { Tooltip } from './tooltip';

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[background,box-shadow,transform,scale,color] duration-(--dur-fast) active:scale-[0.97] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-(--press) disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
        outline: 'border bg-background hover:bg-muted hover:text-foreground',
        ghost: 'text-muted-foreground hover:bg-secondary hover:text-foreground',
        destructive: 'bg-destructive text-white shadow-sm hover:bg-destructive/90',
        link: 'h-auto p-0 text-primary hover:underline underline-offset-4',
        soft: 'bg-primary-soft text-primary hover:bg-primary/20',
        dark: 'bg-foreground text-background hover:bg-foreground/85',
        glow: 'bg-primary text-primary-foreground shadow-[0_0_0_0_var(--primary)] hover:shadow-[0_0_24px_2px_color-mix(in_srgb,var(--primary)_60%,transparent)] hover:-translate-y-px',
        shine: 'relative overflow-hidden bg-foreground text-background before:absolute before:inset-0 before:-translate-x-full before:bg-gradient-to-r before:from-transparent before:via-white/40 before:to-transparent before:transition-transform before:duration-(--dur-slow) hover:before:translate-x-full',
        brutal: 'border-2 border-foreground bg-warning text-black shadow-[3px_3px_0_0_var(--foreground)] hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_0_var(--foreground)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none',
        raised: 'border-b-4 border-primary/60 bg-primary text-primary-foreground hover:brightness-110 active:translate-y-0.5 active:border-b-2',
        outlineGlow: 'border border-primary/40 bg-transparent text-primary hover:border-primary hover:bg-primary/10 hover:shadow-[0_0_16px_color-mix(in_srgb,var(--primary)_35%,transparent)]',
      },
      shape: { default: '', pill: 'rounded-full' },
      size: {
        xs: 'h-7 px-2.5 text-xs',
        sm: 'h-(--control-h-sm) px-3 text-[13px]',
        md: 'h-(--control-h) px-4',
        lg: 'h-(--control-h-lg) px-6 text-[15px]',
        icon: 'size-(--control-h)',
        'icon-sm': 'size-(--control-h-sm)',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md', shape: 'default' },
  },
);

/** Icon-style ghost buttons take a colour from what they do (read from their label), so Edit is blue, Delete red, and so on. */
const ACTION_TONES: [RegExp, string][] = [
  [/^(delete|remove|discard)/i, 'bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive'],
  [/^(edit|rename|change)/i, 'bg-info/10 text-info hover:bg-info/20 hover:text-info'],
  [/^(approve|accept|restore|turn on|activate)/i, 'bg-success/10 text-success hover:bg-success/20 hover:text-success'],
  [/^(reject|decline|cancel request|deactivate|turn off)/i, 'bg-warning/10 text-warning hover:bg-warning/20 hover:text-warning'],
  [/^(send|email|mail|test|resend|assign|map |give)/i, 'bg-success/10 text-success hover:bg-success/20 hover:text-success'],
  [/^(preview|view|open|review|details|print|download|export|who can)/i, 'bg-primary-soft text-primary hover:bg-primary/20 hover:text-primary'],
];
const actionTone = (label?: string) => ACTION_TONES.find(([re]) => re.test((label ?? '').trim()))?.[1];

/** A plain-text button with one of these first words gets a matching icon, so every page looks alike without each one asking for it. */
const AUTO_ICONS: [RegExp, React.ComponentType][] = [
  [/^(approve|accept)/i, CheckCircleIcon],
  [/^(reject|decline)/i, XCircleIcon],
  [/^(delete|remove|discard)/i, TrashIcon],
  [/^(edit|rename)/i, EditIcon],
  [/^(add|new|create|invite)/i, PlusIcon],
  [/^(save|update)/i, SaveIcon],
  [/^(submit|send|resend|notify)/i, SendIcon],
  [/^(confirm|yes|done|mark|apply|set |turn on|activate|restore)/i, CheckIcon],
  [/^(export|download)/i, DownloadIcon],
  [/^(import|upload)/i, UploadIcon],
  [/^(search|find|filter)/i, SearchIcon],
  [/^(print)/i, PrinterIcon],
  [/^(refresh|reload|retry|try again)/i, RefreshIcon],
  [/^(view|open|preview|show|review)/i, EyeIcon],
  [/^(copy)/i, CopyIcon],
  [/^(back|previous)/i, ArrowLeftIcon],
  [/^(next|continue)/i, ArrowRightIcon],
  [/^(assign|map )/i, UserPlusIcon],
  [/^(change password|reset password)/i, KeyIcon],
  [/^(sign in|log in|login)/i, LogInIcon],
  [/^(sign out|log out|logout)/i, LogOutIcon],
];
const plainText = (c: React.ReactNode) => {
  const parts = React.Children.toArray(c);
  return parts.length > 0 && parts.every((p) => typeof p === 'string' || typeof p === 'number') ? parts.join('') : '';
};
const autoIcon = (c: React.ReactNode) => AUTO_ICONS.find(([re]) => re.test(plainText(c).trim()))?.[1];
/** "Approve" buttons are green whatever their variant, like the small ghost ones. */
const GREEN = 'bg-success text-white shadow-sm hover:bg-success/90';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, shape, asChild, loading, children, disabled, title, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const tone = variant === 'ghost' ? actionTone(props['aria-label'] ?? title) : undefined;
    const label = plainText(children).trim();
    // The browser's own tooltip is replaced by ours: `title` always, and the aria-label of a button that shows no text (an icon button).
    const tip = title ?? (!label && props['aria-label'] && !loading ? props['aria-label'] : undefined);
    const green = (variant == null || variant === 'primary') && /^(approve|accept)/i.test(label);
    const Auto = !asChild && !loading && !(size === 'icon' || size === 'icon-sm') ? autoIcon(children) : undefined;
    const button = (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, shape }), tone && 'mx-0.5', tone, green && GREEN, className)}
        disabled={disabled || loading}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading && <LoaderIcon className="animate-spin" />}
            {Auto && <Auto />}
            {children}
          </>
        )}
      </Comp>
    );
    return tip ? <Tooltip content={tip}>{button}</Tooltip> : button;
  },
);
Button.displayName = 'Button';
