'use client';

import {
  CalendarCheck,
  Circle,
  CircleCheck,
  CircleX,
  Clock,
  type LucideIcon,
  TriangleAlert,
  Wrench,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type Entity, type StateOf, type Tone, toneOf } from '@/domain/states';
import { cn } from '@/shared/lib/cn';

/** Every tone has its own shape, so the state still reads without colour. */
const tones = {
  neutral: ['bg-neutral-bg text-neutral-fg', Circle],
  scheduled: ['bg-scheduled-bg text-scheduled-fg', CalendarCheck],
  progress: ['bg-progress-bg text-progress-fg', Wrench],
  waiting: ['bg-waiting-bg text-waiting-fg', Clock],
  success: ['bg-success-bg text-success-fg', CircleCheck],
  danger: ['bg-danger-bg text-danger-fg', TriangleAlert],
} as const satisfies Record<Tone, readonly [string, LucideIcon]>;

export function ToneBadge({ tone, icon, children }: { tone: Tone; icon?: LucideIcon; children: string }) {
  const [colour, toneIcon] = tones[tone];
  const Icon = icon ?? toneIcon;
  return (
    <span
      className={cn(
        'inline-flex h-6 w-fit max-w-full shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap',
        colour,
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.25} aria-hidden />
      {children}
    </span>
  );
}

/** The only way to show a record state. Tone comes from domain/states, words from messages/states. */
export function StatusBadge<E extends Entity>({ entity, state }: { entity: E; state: StateOf<E> }) {
  const t = useTranslations('states');
  const own = `${entity}.${state}`;
  // An entity may override the shared word, e.g. a held custody is "In our custody", a held request "On hold".
  const key = (t.has(own as never) ? own : `any.${state}`) as 'any.open';
  // Cancelled is red like a failure, by the design system. The cross says that it is over, not that it needs help.
  return (
    <ToneBadge tone={toneOf(entity, state)} icon={state === 'cancelled' ? CircleX : undefined}>
      {t(key)}
    </ToneBadge>
  );
}

/** Road hazard. A separate flag by rule: never merge it with priority or infer one from the other. */
export function HazardFlag() {
  const t = useTranslations('common');
  return (
    <span className="inline-flex h-6 w-fit items-center gap-1.5 rounded-sm bg-hazard px-2 text-xs font-semibold whitespace-nowrap text-on-hazard">
      <TriangleAlert className="size-3.5" strokeWidth={2.25} aria-hidden />
      {t('hazard')}
    </span>
  );
}
