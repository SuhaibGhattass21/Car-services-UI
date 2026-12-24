'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';
import { tasksQuery, useSubmit, type Task } from '../api';

/**
 * Goes on a record page. While one of my claimed tasks points at this record it shows the Submit bar.
 * `resultId` is the id of what the work produced (a submission, a diagnosis…); without it Submit explains why not.
 */
export function TaskBar({
  targetType,
  target,
  resultId,
}: {
  targetType: string;
  target: string;
  resultId?: string;
}) {
  const owner = useSession().actor_id;
  const mine = useQuery(tasksQuery({ state: 'claimed', owner }));
  const task = mine.data?.items.find((x) => x.target_type === targetType && x.target === target);
  return task ? <Bar task={task} resultId={resultId} /> : null;
}

function Bar({ task, resultId }: { task: Task; resultId?: string }) {
  const t = useTranslations('tasks');
  const toast = useToast();
  const submit = useSubmit(task);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-accent-soft p-4">
      <div className="grid gap-0.5">
        <strong>{t('working')}</strong>
        <span className="text-sm text-muted">{resultId ? task.kind : t('needsResult')}</span>
      </div>
      <Button
        variant="primary"
        busy={submit.isPending}
        disabled={!resultId}
        onClick={() =>
          resultId && submit.mutate({ result_id: resultId }, { onSuccess: () => toast(t('submitted')) })
        }
      >
        {t('submit')}
      </Button>
    </div>
  );
}
