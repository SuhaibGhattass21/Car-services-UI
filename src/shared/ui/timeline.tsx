'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { Tone } from '@/domain/states';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/time';

export interface TimelineEntry {
  id: string;
  /** ISO instant. Shown as exact Cairo time. */
  at: string;
  /** Who did it. Never blank: a system step says "System". */
  actor: string;
  /** What happened, in words, with the revision or label it was made under (R-21). */
  text: ReactNode;
  tone?: Tone;
}

const dot = {
  neutral: 'bg-line-strong',
  scheduled: 'bg-scheduled-fg',
  progress: 'bg-progress-fg',
  waiting: 'bg-waiting-fg',
  success: 'bg-success-fg',
  danger: 'bg-danger-fg',
} as const satisfies Record<Tone, string>;

/** Newest first. Each entry has an actor and an exact time, and its tone is also in the words. */
export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  const t = useTranslations('record');
  const locale = useLocale() as 'ar' | 'en';
  const sorted = [...entries].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <ol aria-label={t('timeline')} className="grid">
      {sorted.map((e) => (
        <li key={e.id} className="relative grid grid-cols-[1rem_1fr] gap-3 pb-5 last:pb-0">
          <span aria-hidden className="relative mt-2 grid justify-items-center">
            <span className={cn('z-10 size-3 rounded-full', dot[e.tone ?? 'neutral'])} />
            <span className="absolute inset-y-3 w-px bg-line [li:last-child_&]:hidden" />
          </span>
          <div className="grid gap-0.5">
            <p>{e.text}</p>
            <p className="text-sm text-muted">
              {e.actor} ·{' '}
              <time dateTime={e.at} className="ltr-data">
                {formatDateTime(e.at, locale)}
              </time>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
