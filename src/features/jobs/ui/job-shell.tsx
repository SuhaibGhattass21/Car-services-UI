'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { StatusBadge } from '@/shared/ui/status';
import { QueryView } from '@/shared/ui/query-view';
import { JobStage, RecordHeader, RouteTabs } from '@/shared/ui/record';
import { useSession } from '@/shared/session';
import { type Job, holdsQuery, jobQuery, workOrdersQuery } from '../api';
import { openHolds } from '../rules';
import { ClosingList, useJobActions } from './finish';
import { Holds } from './holds';

/** The job's header and track, its holds and its tabs. `tabs` is the route's list (app/(portal)/jobs/[id]/tabs.ts). */
function Header({
  job,
  roles,
  held,
  work,
  children,
}: {
  job: Job;
  roles: string[];
  held: boolean;
  work?: string[];
  children?: ReactNode;
}) {
  const t = useTranslations('jobs');
  const { primary, actions, dialogs } = useJobActions(job, roles);
  return (
    <RecordHeader
      reference={job.ref}
      subject={job.vehicle}
      status={<StatusBadge entity="job" state={job.state} />}
      at={job.created_at}
      primary={primary}
      actions={actions}
    >
      <JobStage job={job.state} custody={job.custody ? 'present' : undefined} workOrders={work} held={held} />
      {held && <p className="text-sm text-muted">{t('stoppedByHold')}</p>}
      {children}
      {dialogs}
    </RecordHeader>
  );
}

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
            <Header job={j} roles={roles} held={held} work={work.data?.items.map((w) => w.state)} />
            {roles.includes('Ops') && j.state !== 'terminated' && <ClosingList job={j} />}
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
