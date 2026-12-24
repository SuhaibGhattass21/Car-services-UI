'use client';

import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Age } from '@/shared/ui/data';
import { StatusBadge } from '@/shared/ui/status';
import type { Task } from '../api';

/** The reason a task came back. Not in the contract yet (backend-questions Q18); shown if the server sends it. */
export const reasonOf = (task: Task) => (task as Task & { reason?: string }).reason;

export function TaskRow({
  task,
  action,
  showReason,
}: {
  task: Task;
  action?: ReactNode;
  showReason?: boolean;
}) {
  const t = useTranslations('tasks');
  const reason = reasonOf(task);
  return (
    <div className="openable flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-4">
      <div className="grid min-w-0 gap-1">
        <Link
          href={`/work/${task.id}` as Route}
          className="font-semibold after:absolute after:inset-0 after:content-['']"
        >
          {task.kind}
        </Link>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <StatusBadge entity="task" state={task.state} />
          {task.due && (
            <span>
              {t('due')} <Age at={task.due} />
            </span>
          )}
        </div>
        {showReason && (
          <p className="text-sm">
            <strong>{t('reason')}: </strong>
            {reason ?? <span className="text-muted">{t('noReason')}</span>}
          </p>
        )}
      </div>
      {action && <div className="relative z-10">{action}</div>}
    </div>
  );
}
