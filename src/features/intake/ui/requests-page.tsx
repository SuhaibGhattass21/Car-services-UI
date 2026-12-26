'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePlates, VehicleCell } from '@/shared/pickers/vehicle-cell';
import { Age, Ref } from '@/shared/ui/data';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { HazardFlag, StatusBadge, ToneBadge } from '@/shared/ui/status';
import { type Request, requestsQuery } from '../api';

/** Priority and hazard are two columns: one never implies the other (R-06). */
export function RequestsPage() {
  const t = useTranslations('requests');
  const s = useTranslations('states.any');
  const state = useQueueState([
    {
      key: 'state',
      label: t('state'),
      options: (['submitted', 'review', 'fees', 'held', 'confirmed', 'declined', 'cancelled'] as const).map(
        (v) => ({ value: v, label: s(v) }),
      ),
    },
  ]);
  const query = useQuery(
    requestsQuery({ state: state.filters.state as Request['state'] | undefined }, state.key),
  );
  const plates = usePlates();
  const columns: Column<Request>[] = [
    { id: 'ref', header: t('reference'), cell: (r) => <Ref>{r.ref}</Ref> },
    { id: 'state', header: t('state'), cell: (r) => <StatusBadge entity="request" state={r.state} /> },
    {
      id: 'priority',
      header: t('priority'),
      cell: (r) => (
        <ToneBadge tone={r.priority === 'emergency' ? 'waiting' : 'scheduled'}>
          {t(`priorities.${r.priority}`)}
        </ToneBadge>
      ),
    },
    {
      id: 'hazard',
      header: t('hazard'),
      cell: (r) => (r.hazard ? <HazardFlag /> : <span className="text-muted">{'—'}</span>),
    },
    {
      id: 'plate',
      header: t('plate'),
      cell: (r) => <VehicleCell id={r.vehicle} plates={plates} />,
      priority: 'low',
    },
    { id: 'age', header: t('age'), cell: (r) => <Age at={r.created_at} />, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(r) => `/requests/${r.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}
