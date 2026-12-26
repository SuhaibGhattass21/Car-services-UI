'use client';

import { Ellipsis } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { stageOf, type StageInput } from '@/domain/stage';
import { JobTrack } from '@/shared/brand/job-track';
import { cn } from '@/shared/lib/cn';
import { Cover, SubjectName } from '@/shared/names/named';
import { Button } from './button';
import { Age, Plate, Ref } from './data';
import { InSection } from './page-state';
import { HazardFlag } from './status';

export interface MenuAction {
  id: string;
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

/**
 * The top of every detail page: reference, status, hazard, plate, age, ONE primary action, the rest in a menu.
 * The primary is the next permitted action, labelled with the verb the toast will repeat.
 */
export function RecordHeader({
  reference,
  subject,
  status,
  hazard,
  plate,
  at,
  primary,
  actions = [],
  children,
  heading: Heading = 'h1',
}: {
  reference: string;
  /** The car, the job or the person this record is about, by id: its photo and its name stand beside the reference. */
  subject?: string;
  status?: ReactNode;
  hazard?: boolean;
  plate?: string;
  /** When the record was created or last changed (ISO). */
  at?: string;
  primary?: ReactNode;
  actions?: MenuAction[];
  /** Under the header: for a job, its `JobStage`. */
  children?: ReactNode;
  /** The page's own title is h1. Inside a gallery or a drawer use h2. */
  heading?: 'h1' | 'h2';
}) {
  const t = useTranslations('record');
  return (
    <header className="grid min-w-0 gap-4 rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {subject && <Cover id={subject} />}
        <div className="grid min-w-0 flex-1 gap-2">
          <Heading className="text-xl font-bold md:text-2xl">
            {/* A reference reads left to right. A name in Arabic keeps its own direction. */}
            {/[\u0600-\u06ff]/.test(reference) ? <bdi>{reference}</bdi> : <Ref>{reference}</Ref>}
          </Heading>
          {subject && <SubjectName id={subject} besides={reference} />}
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            {status}
            {hazard && <HazardFlag />}
            {plate && <Plate>{plate}</Plate>}
            {at && <Age at={at} />}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 empty:hidden max-md:w-full max-md:justify-end">
          {primary}
          {actions.length > 0 && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button aria-label={t('more')} size="md" className="w-11 px-0">
                  <Ellipsis aria-hidden className="size-5" />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="pop z-50 min-w-48 rounded-md border border-line bg-raised p-1 shadow-float"
                >
                  {actions.map((a) => (
                    <DropdownMenu.Item
                      key={a.id}
                      onSelect={a.onSelect}
                      className={cn(
                        'flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft',
                        a.danger && 'text-danger-fg',
                      )}
                    >
                      {a.label}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
        </div>
      </div>
      {children}
    </header>
  );
}

/** A job's track, under its header and nowhere else. Reads only states; see `domain/stage.ts`. */
export function JobStage(input: StageInput) {
  const t = useTranslations('record.stage');
  const stage = stageOf(input);
  return (
    <JobTrack
      label={t('label')}
      at={stage.at}
      moving={stage.moving}
      stops={stage.stops.map((id, i) => ({
        id,
        label: t(id),
        note: i === stage.at && stage.note ? t(stage.note) : undefined,
      }))}
    />
  );
}

/** Label and value pairs. Values arrive formatted: the page never calculates them. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 md:grid-cols-2 lg:grid-cols-3">
      {items.map((f) => (
        <div key={f.label} className="grid min-w-0 content-start gap-1">
          <dt className="text-sm text-muted">{f.label}</dt>
          <dd className="font-semibold">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid min-w-0 gap-4 rounded-card border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      <InSection value>{children}</InSection>
    </section>
  );
}

/** Tabs are routes, so a section can be linked and the back button works. */
export function RouteTabs({ tabs }: { tabs: { href: string; label: string }[] }) {
  const t = useTranslations('record');
  const path = usePathname();
  return (
    <nav aria-label={t('tabs')} className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => {
        const current = path === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href as Route}
            aria-current={current ? 'page' : undefined}
            className={cn(
              '-mb-px h-11 shrink-0 border-b-2 px-4 leading-[2.75rem] font-semibold whitespace-nowrap',
              current ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
