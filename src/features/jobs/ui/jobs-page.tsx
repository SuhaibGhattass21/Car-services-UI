'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Named } from '@/shared/names/named';
import { Age, Ref } from '@/shared/ui/data';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { StatusBadge } from '@/shared/ui/status';
import { usePlates, VehicleCell } from '@/shared/pickers/vehicle-cell';
import { type Job, jobsQuery } from '../api';

const states = ['confirmed', 'active', 'ready', 'released', 'closed', 'terminated'] as const;

export function JobsPage() {
  const t = useTranslations('jobs');
  const s = useTranslations('states.any');
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((v) => ({ value: v, label: s(v) })) },
  ]);
  const query = useQuery(jobsQuery(state.filters.state as Job['state'] | undefined, state.key));
  const plates = usePlates();
  const columns: Column<Job>[] = [
    { id: 'ref', header: t('reference'), cell: (j) => <Ref>{j.ref}</Ref> },
    { id: 'state', header: t('state'), cell: (j) => <StatusBadge entity="job" state={j.state} /> },
    {
      id: 'plate',
      header: t('plate'),
      cell: (j) => <VehicleCell id={j.vehicle} plates={plates} />,
      priority: 'low',
    },
    {
      id: 'coordinator',
      header: t('coordinator'),
      cell: (j) => <Named id={j.coordinator} />,
      priority: 'low',
    },
    { id: 'age', header: t('age'), cell: (j) => <Age at={j.created_at} />, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(j) => `/jobs/${j.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}
