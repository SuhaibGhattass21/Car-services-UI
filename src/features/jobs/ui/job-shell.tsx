'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/shared/ui/status';
import { QueryView } from '@/shared/ui/query-view';
import { JobStage, RecordHeader, RouteTabs } from '@/shared/ui/record';
import { useSession } from '@/shared/session';
import { holdsQuery, jobQuery, workOrdersQuery } from '../api';
import { openHolds } from '../rules';
import { Holds } from './holds';

/** The job's header and track, its holds and its tabs. `tabs` is the route's list (app/(portal)/jobs/[id]/tabs.ts). */
export function JobShell({
  id,
  children,
  tabs,
}: {
  id: string;
  children: ReactNode;
  tabs: (roles: string[]) => { id: string; path: string }[];
}) {
  const t = useTranslations('jobs');
  const roles = useSession().roles;
  const job = useQuery(jobQuery(id));
  const holds = useQuery(holdsQuery(id));
  const work = useQuery({
    ...workOrdersQuery(id),
    enabled: roles.some((r) => ['Workshop', 'Ops', 'Technical', 'QC'].includes(r)),
  });
  return (
    <QueryView query={job} empty={t('empty')}>
      {(j) => {
        const held = openHolds(holds.data?.items ?? []).length > 0;
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={j.ref}
              status={<StatusBadge entity="job" state={j.state} />}
              at={j.created_at}
            >
              <JobStage
                job={j.state}
                custody={j.custody ? 'present' : undefined}
                workOrders={work.data?.items.map((w) => w.state)}
                held={held}
              />
              {held && <p className="text-sm text-muted">{t('stoppedByHold')}</p>}
            </RecordHeader>
            <Holds job={id} />
            <RouteTabs
              tabs={tabs(roles).map((x) => ({
                href: `/jobs/${id}${x.path}`,
                label: t(`tabs.${x.id as 'overview'}`),
              }))}
            />
            {children}
          </div>
        );
      }}
    </QueryView>
  );
}
