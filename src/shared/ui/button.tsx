'use client';

import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { CarLine } from '@/shared/brand/loader';
import { cn } from '@/shared/lib/cn';

const look = {
  primary: 'bg-action text-on-action hover:bg-action-hover active:bg-action-hover',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-accent-soft active:bg-sunken',
  dark: 'bg-ink text-canvas hover:bg-muted active:bg-muted',
  quiet: 'text-ink hover:bg-sunken active:bg-line',
  danger: 'bg-danger-bg text-danger-fg hover:outline-2 hover:outline-danger-fg',
} as const;
const box = { sm: 'h-10 px-3', md: 'h-11 px-5' } as const;

interface Props extends ComponentProps<'button'> {
  variant?: keyof typeof look;
  size?: keyof typeof box;
  /** The command is running: the car line runs, the label stays, a second press does nothing. */
  busy?: boolean;
  /** Render the child (a `<Link>`) with the button's look. */
  asChild?: boolean;
}

/** One primary per screen: the next permitted action. Label it with the verb the toast will repeat. */
export function Button({
  variant = 'secondary',
  size = 'md',
  busy = false,
  asChild = false,
  className,
  children,
  onClick,
  ...rest
}: Props) {
  const classes = cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap',
    'transition-colors duration-(--quick) disabled:cursor-not-allowed disabled:opacity-55',
    look[variant],
    box[size],
    className,
  );
  if (asChild)
    return (
      <Slot.Root className={classes} {...rest}>
        {children}
      </Slot.Root>
    );
  return (
    <button
      type="button"
      className={classes}
      aria-busy={busy || undefined}
      onClick={busy ? (e) => e.preventDefault() : onClick}
      {...rest}
    >
      {busy && <CarLine className="w-6" />}
      {children}
    </button>
  );
}
