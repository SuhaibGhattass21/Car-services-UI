'use client';

import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useWord } from '@/shared/i18n/word';
import { useAbout } from '@/shared/names/named';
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
  const word = useWord();
  const about = useAbout(task.target);
  const reason = reasonOf(task);
  return (
    <div className="openable flex flex-wrap items-center gap-4 rounded-card border border-line bg-surface p-3 shadow-card md:pe-4">
      {about.picture}
      <div className="grid min-w-0 flex-1 gap-1">
        <Link
          href={`/work/${task.id}` as Route}
          className="font-semibold after:absolute after:inset-0 after:content-['']"
        >
          {word(task.kind)}
        </Link>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <StatusBadge entity="task" state={task.state} />
          {about.text && <span className="min-w-0 truncate">{about.text}</span>}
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
