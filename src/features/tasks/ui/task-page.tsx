'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { targetRoute } from '@/domain/targets';
import { Button } from '@/shared/ui/button';
import { Ref } from '@/shared/ui/data';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { taskQuery } from '../api';
import { ClaimButton } from './claim-button';
import { reasonOf } from './task-row';

/** The plain task page: what it is, who has it, and the way to the record where the work is done. */
export function TaskPage({ id }: { id: string }) {
  const t = useTranslations('tasks');
  const query = useQuery(taskQuery(id));
  return (
    <QueryView query={query} empty={t('emptyAvailable')}>
      {(task) => {
        const route = targetRoute(task.target_type, task.target);
        return (
          <div className="grid gap-4">
            <RecordHeader
              reference={task.kind}
              status={<StatusBadge entity="task" state={task.state} />}
              at={task.updated_at}
              primary={
                task.state === 'queued' ? (
                  <ClaimButton task={task} />
                ) : route ? (
                  <Button asChild variant="primary">
                    <Link href={route as Route}>{t('openRecord')}</Link>
                  </Button>
                ) : undefined
              }
            />
            {task.state === 'returned' && (
              <Section title={t('reason')}>
                <p>{reasonOf(task) ?? <span className="text-muted">{t('noReason')}</span>}</p>
              </Section>
            )}
            <Section title={t('taskTitle')}>
              <Facts
                items={[
                  { label: t('kind'), value: task.kind },
                  { label: t('target'), value: <Ref>{`${task.target_type} ${task.target}`}</Ref> },
                  ...(task.owner ? [{ label: t('owner'), value: <Ref>{task.owner}</Ref> }] : []),
                ]}
              />
              {!route && <p className="text-muted">{t('plain')}</p>}
            </Section>
          </div>
        );
      }}
    </QueryView>
  );
}
