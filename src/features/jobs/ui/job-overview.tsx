'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { Named } from '@/shared/names/named';
import { Button } from '@/shared/ui/button';
import { Age, Ref } from '@/shared/ui/data';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { usePlates, VehicleCell } from '@/shared/pickers/vehicle-cell';
import { useSession } from '@/shared/session';
import { jobQuery, workOrdersQuery } from '../api';

export function JobOverview({ id }: { id: string }) {
  const t = useTranslations('jobs');
  const roles = useSession().roles;
  const job = useQuery(jobQuery(id));
  const plates = usePlates();
  const canSeeWork = roles.some((r) => ['Workshop', 'Ops', 'Technical', 'QC'].includes(r));
  const work = useQuery({ ...workOrdersQuery(id), enabled: canSeeWork });
  return (
    <div className="grid gap-6">
      <Section title={t('overview')}>
        {job.data && (
          <Facts
            items={[
              { label: t('vehicle'), value: <VehicleCell id={job.data.vehicle} plates={plates} /> },
              { label: t('coordinator'), value: <Named id={job.data.coordinator} /> },
              {
                label: t('request'),
                value: (
                  <Button asChild size="sm">
                    <Link href={`/requests/${job.data.request}` as Route}>{t('openRequest')}</Link>
                  </Button>
                ),
              },
              ...(job.data.closed_at
                ? [{ label: t('closedAt'), value: <Age at={job.data.closed_at} /> }]
                : []),
            ]}
          />
        )}
      </Section>
      {canSeeWork && (
        <Section title={t('workOrders')}>
          <QueryView query={work} empty={t('noWork')}>
            {(page) => (
              <ul className="grid gap-2">
                {page.items.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                  >
                    <span className="grid">
                      <Ref>{w.ref}</Ref>
                      <span className="text-sm text-muted">{w.scope}</span>
                    </span>
                    <StatusBadge entity="work_order" state={w.state} />
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Section>
      )}
    </div>
  );
}
