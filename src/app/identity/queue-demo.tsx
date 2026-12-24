'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { poll } from '@/shared/api/polling';
import type { Page } from '@/shared/api/types';
import { Button } from '@/shared/ui/button';
import { Age, Ref } from '@/shared/ui/data';
import { Queue, useQueueState } from '@/shared/ui/queue';
import { HazardFlag, StatusBadge } from '@/shared/ui/status';

interface Row {
  id: string;
  ref: string;
  state: 'submitted' | 'confirmed';
  hazard: boolean;
  at: string;
}
const make = (n: number): Row => ({
  id: `demo-${n}`,
  ref: `REQ-2026-${String(400 + n).padStart(6, '0')}`,
  state: n % 3 === 0 ? 'confirmed' : 'submitted',
  hazard: n % 4 === 0,
  at: new Date(Date.UTC(2026, 11, 20, 9, 0) - n * 3_600_000).toISOString(),
});
let rows = Array.from({ length: 12 }, (_, i) => make(i + 1));

/** The queue on local data. Nothing is sent anywhere. */
export function QueueDemo() {
  const t = useTranslations('identity.queueDemo');
  const client = useQueryClient();
  const [added, setAdded] = useState(0);
  const defs = [
    {
      key: 'state',
      label: t('state'),
      options: (['submitted', 'confirmed'] as const).map((value) => ({
        value,
        label: t(`states.${value}`),
      })),
    },
  ];
  const state = useQueueState(defs);
  const query = useQuery({
    queryKey: ['demo-queue', state.key],
    queryFn: (): Page<Row> => {
      const list = rows.filter((r) => !state.filters.state || r.state === state.filters.state);
      const start = Number(state.cursor ?? 0);
      return {
        items: list.slice(start, start + 5),
        next_cursor: start + 5 < list.length ? String(start + 5) : null,
      };
    },
    refetchInterval: poll.queue,
  });
  return (
    <div className="grid gap-4">
      <div>
        <Button
          onClick={() => {
            rows = [make(-added - 1), make(-added - 2), ...rows];
            setAdded(added + 2);
            void client.refetchQueries({ queryKey: ['demo-queue'] });
          }}
        >
          {t('simulate')}
        </Button>
      </div>
      <Queue
        query={query}
        state={state}
        label={t('table')}
        empty={t('empty')}
        rowHref={(r) => `/identity#${r.id}`}
        columns={[
          { id: 'ref', header: t('reference'), cell: (r) => <Ref>{r.ref}</Ref> },
          { id: 'state', header: t('state'), cell: (r) => <StatusBadge entity="request" state={r.state} /> },
          {
            id: 'hazard',
            header: t('hazard'),
            cell: (r) => (r.hazard ? <HazardFlag /> : null),
            priority: 'low',
          },
          { id: 'age', header: t('age'), cell: (r) => <Age at={r.at} />, priority: 'low' },
        ]}
      />
    </div>
  );
}
