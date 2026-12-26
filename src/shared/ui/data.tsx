'use client';

import { useLocale } from 'next-intl';
import { type ReactNode, useSyncExternalStore } from 'react';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/money';
import { formatAge, formatDateTime } from '@/shared/lib/time';

/** References, phones and codes: always left to right, even inside Arabic text. */
export const Ref = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('ltr-data', className)}>{children}</span>
);

/** Integer minor units in, "EGP 1,250.00" out. */
export const Money = ({ minor, className }: { minor: number; className?: string }) => (
  <span className={cn('ltr-data', className)}>{formatMoney(minor, useLocale())}</span>
);

/** The plate exactly as it was entered. Letters and digits keep their own direction. */
export const Plate = ({ children }: { children: string }) => (
  <bdi className="plate inline-block rounded-sm border border-line-strong bg-surface px-2 pt-1.5 pb-0.5 text-sm leading-tight font-semibold tracking-wide whitespace-nowrap">
    {children}
  </bdi>
);

let now = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
/** One shared clock for every age on the page. */
const clock = (listener: () => void) => {
  listeners.add(listener);
  timer ??= setInterval(() => {
    now = Date.now();
    listeners.forEach((l) => l());
  }, 30_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    clearInterval(timer);
    timer = undefined;
  };
};

/** A record saved a moment ago by a server whose clock runs ahead is "now", not "in 1 min". A due time stays ahead. */
const settle = (current: number, at: number) => (at > current && at - current < 90_000 ? at : current);

/** "4 min ago", "in 2 hr", exact Cairo time on hover. The server renders the exact time, so hydration always matches. */
export function Age({ at }: { at: string }) {
  const locale = useLocale();
  const current = useSyncExternalStore<number | null>(
    clock,
    () => now,
    () => null,
  );
  const exact = formatDateTime(at, locale);
  return (
    <time dateTime={at} title={exact} className="whitespace-nowrap">
      {current === null ? exact : formatAge(at, settle(current, Date.parse(at)), locale)}
    </time>
  );
}
