'use client';

import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { dirOf } from '@/shared/i18n/config';
import { useSession } from '@/shared/session';
import { QueryView } from '@/shared/ui/query-view';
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
  // Rows slide along the reading direction when they leave Available for Mine.
  const shift = dirOf(useLocale() as 'ar' | 'en') === 'rtl' ? -32 : 32;
  return (
    <section aria-label={title} className="grid gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <QueryView query={query} empty={empty}>
        {(page) => (
          <MotionConfig reducedMotion="user">
            <ul className="grid gap-2">
              <AnimatePresence initial={false}>
                {page.items.map((task) => (
                  <motion.li
                    key={task.id}
                    layout="position"
                    initial={{ opacity: 0, x: -shift }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: shift }}
                    transition={{ duration: 0.22 }}
                  >
                    <TaskRow
                      task={task}
                      showReason={returned}
                      action={claimable ? <ClaimButton task={task} /> : undefined}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </MotionConfig>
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
      <h1 className="text-3xl font-bold">{t('title')}</h1>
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
