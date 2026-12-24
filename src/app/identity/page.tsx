import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { machines } from '@/domain/states';
import { JobTrack } from '@/shared/brand/job-track';
import { LiveDot } from '@/shared/brand/live-dot';
import { Loader } from '@/shared/brand/loader';
import { Logo } from '@/shared/brand/logo';
import { Button } from '@/shared/ui/button';
import { Age, Money, Plate, Ref } from '@/shared/ui/data';
import { HazardFlag, StatusBadge } from '@/shared/ui/status';

import { PickersDemo } from './pickers-demo';
import { FormsDemo } from './forms-demo';
import { EvidenceDemo } from './evidence-demo';
import { RecordDemo } from './record-demo';
import { QueueDemo } from './queue-demo';
import { DecisionDemo } from './decision-demo';
import { FormDemo } from './form-demo';
import { StatesDemo } from './states-demo';

const swatches = [
  'bg-canvas',
  'bg-surface',
  'bg-sunken',
  'bg-accent-soft',
  'bg-nav',
  'bg-brand',
  'bg-action',
  'bg-chart-1',
  'bg-chart-2',
  'bg-chart-3',
  'bg-chart-4',
  'bg-chart-5',
  'bg-chart-6',
];
const stops = ['confirmed', 'dispatched', 'arrived', 'workshop', 'repair', 'qc', 'ready', 'done'] as const;
const requestStates = Object.keys(machines.request) as (keyof typeof machines.request)[];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 rounded-card border border-line bg-surface p-6 shadow-card">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** The component gallery. It stands in for Storybook: every shared/ui component gets a section here. */
export default async function IdentityPage() {
  const t = await getTranslations('identity');
  return (
    <main className="mx-auto grid max-w-5xl gap-6 p-6">
      <header className="grid gap-3">
        <Logo className="w-60" />
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="max-w-prose text-lg text-muted">{t('intro')}</p>
      </header>
      <Section title={t('logo')}>
        <div className="flex flex-wrap items-center gap-6">
          <Logo className="w-48" />
          <Logo kind="mark" className="w-16" />
          <span className="rounded-md bg-nav p-5">
            <Logo onNav className="w-48" />
          </span>
        </div>
      </Section>
      <Section title={t('track')}>
        <JobTrack
          label={t('progress')}
          at={4}
          moving
          stops={stops.map((id) => ({ id, label: t(`stops.${id}`) }))}
        />
      </Section>
      <Section title={t('states')}>
        <ul className="flex flex-wrap gap-2">
          {requestStates.map((state) => (
            <li key={state}>
              <StatusBadge entity="request" state={state} />
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t('buttons')}>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">{t('button.primary')}</Button>
          <Button>{t('button.secondary')}</Button>
          <Button variant="dark">{t('button.dark')}</Button>
          <Button variant="quiet">{t('button.quiet')}</Button>
          <Button variant="danger">{t('button.danger')}</Button>
          <Button variant="primary" busy>
            {t('button.busy')}
          </Button>
        </div>
      </Section>
      <Section title={t('forms')}>
        <FormDemo />
      </Section>
      <Section title={t('pageStatesTitle')}>
        <StatesDemo />
      </Section>
      <Section title={t('decisionTitle')}>
        <DecisionDemo />
      </Section>
      <Section title={t('queueTitle')}>
        <Suspense>
          <QueueDemo />
        </Suspense>
      </Section>
      <Section title={t('recordTitle')}>
        <RecordDemo />
      </Section>
      <Section title={t('evidenceTitle')}>
        <EvidenceDemo />
      </Section>
      <Section title={t('formsTitle')}>
        <FormsDemo />
      </Section>
      <Section title={t('pickersTitle')}>
        <PickersDemo />
      </Section>
      <Section title={t('data')}>
        <div className="flex flex-wrap items-center gap-4">
          <Ref>{'REQ-2026-000418'}</Ref>
          <Plate>{'س ط ع 4821'}</Plate>
          <Money minor={125000} />
          <Age at="2026-12-20T09:14:00Z" />
          <HazardFlag />
        </div>
      </Section>
      <Section title={t('position')}>
        <div className="flex flex-wrap gap-6">
          <LiveDot status="live" label={t('live')} />
          <LiveDot status="stale" label={t('stale')} />
          <LiveDot status="unavailable" label={t('unavailable')} />
        </div>
      </Section>
      <Section title={t('loader')}>
        <Loader label={t('loading')} />
      </Section>
      <Section title={t('type')}>
        <p className="text-4xl font-bold">{t('display')}</p>
        <p className="max-w-prose text-base">{t('body')}</p>
      </Section>
      <Section title={t('colours')}>
        <ul className="grid grid-cols-6 gap-2 md:grid-cols-12">
          {swatches.map((c) => (
            <li key={c} className={`h-12 rounded-md border border-line ${c}`} />
          ))}
        </ul>
      </Section>
    </main>
  );
}
