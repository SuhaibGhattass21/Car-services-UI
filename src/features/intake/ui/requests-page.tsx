'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { vehiclesQuery } from '@/shared/pickers/api';
import { Age, Plate, Ref } from '@/shared/ui/data';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { HazardFlag, StatusBadge, ToneBadge } from '@/shared/ui/status';
import { type Request, requestsQuery } from '../api';

/** Plates come from the vehicle list, which only some roles may read. Without it the vehicle shows as a reference. */
export function usePlates() {
  const vehicles = useQuery(vehiclesQuery());
  return new Map((vehicles.data?.items ?? []).map((v) => [v.id, v.plate]));
}

export function VehicleCell({ id, plates }: { id: string; plates: Map<string, string> }) {
  const plate = plates.get(id);
  return plate ? <Plate>{plate}</Plate> : <Ref>{id.slice(0, 8)}</Ref>;
}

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
      <h1 className="text-3xl font-bold">{t('title')}</h1>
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
