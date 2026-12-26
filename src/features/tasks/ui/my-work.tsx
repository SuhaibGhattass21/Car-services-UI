'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSession } from '@/shared/session';
import { Empty } from '@/shared/ui/page-state';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Sliding } from '@/shared/ui/sliding';
import { type TaskFilters, tasksQuery } from '../api';
import { ClaimButton } from './claim-button';
import { TaskRow } from './task-row';

function Queue({
  title,
  filters,
  empty,
  returned,
  claimable,
}: {
  title: string;
  filters: TaskFilters;
  empty: string;
  returned?: boolean;
  claimable?: boolean;
}) {
  const query = useQuery(tasksQuery(filters));
  return (
    <section aria-label={title} className="grid gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <QueryView query={query} empty={<Empty small>{empty}</Empty>}>
        {(page) => (
          <Sliding items={page.items}>
            {(task) => (
              <TaskRow
                task={task}
                showReason={returned}
                action={claimable || returned ? <ClaimButton task={task} /> : undefined}
              />
            )}
          </Sliding>
        )}
      </QueryView>
    </section>
  );
}

/** Returned first, then what is mine, then what my teams can take. It polls: this is the inbox (G-13). */
export function MyWork() {
  const t = useTranslations('tasks');
  // `owner` is the staff record of the signed-in person; the session carries the principal (backend-questions Q18).
  const owner = useSession().actor_id;
  return (
    <div className="grid gap-8">
      <PageTitle>{t('title')}</PageTitle>
      <Queue
        title={t('returned')}
        filters={{ state: 'returned', owner }}
        empty={t('emptyReturned')}
        returned
      />
      <Queue title={t('mine')} filters={{ state: 'claimed', owner }} empty={t('emptyMine')} />
      <Queue title={t('available')} filters={{ state: 'queued' }} empty={t('emptyAvailable')} claimable />
    </div>
  );
}
