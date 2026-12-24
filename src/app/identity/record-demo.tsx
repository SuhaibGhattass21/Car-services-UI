'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Money } from '@/shared/ui/data';
import { Facts, JobStage, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { Timeline } from '@/shared/ui/timeline';

/** A job page's skeleton on sample values. */
export function RecordDemo() {
  const t = useTranslations('identity.recordDemo');
  return (
    <div className="grid gap-4">
      <RecordHeader
        heading="h2"
        reference="JOB-2026-000118"
        status={<StatusBadge entity="job" state="active" />}
        hazard
        plate={'س ط ع 4821'}
        at="2026-12-20T09:14:00Z"
        primary={<Button variant="primary">{t('primary')}</Button>}
        actions={[
          { id: 'hold', label: t('hold'), onSelect: () => {} },
          { id: 'cancel', label: t('cancel'), onSelect: () => {}, danger: true },
        ]}
      >
        <JobStage job="active" custody="held" workOrders={['in_progress']} />
      </RecordHeader>
      <Section title={t('facts')}>
        <Facts
          items={[
            { label: t('coordinator'), value: t('who') },
            { label: t('amount'), value: <Money minor={125000} /> },
            { label: t('vehicle'), value: 'Kia Sportage 2021' },
          ]}
        />
      </Section>
      <Section title={t('history')}>
        <Timeline
          entries={[
            { id: '1', at: '2026-12-20T09:14:00Z', actor: t('who'), text: t('e1') },
            { id: '2', at: '2026-12-20T10:02:00Z', actor: t('system'), text: t('e2'), tone: 'success' },
            { id: '3', at: '2026-12-20T11:40:00Z', actor: t('who'), text: t('e3'), tone: 'waiting' },
          ]}
        />
      </Section>
    </div>
  );
}
