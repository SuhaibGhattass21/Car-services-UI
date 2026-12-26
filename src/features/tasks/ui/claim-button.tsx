'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ApiProblem } from '@/shared/api/problem';
import { Named } from '@/shared/names/named';
import { staffQuery } from '@/shared/pickers/api';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';
import { type Task, useClaim } from '../api';

/** Who holds a task now, by name when the person's role may read staff, otherwise by reference (G-06). */
function Owner({ id }: { id: string }) {
  const staff = useQuery(staffQuery());
  const person = staff.data?.items.find((s) => s.id === id);
  return person ? <strong>{person.full_name}</strong> : <Named id={id} />;
}

/**
 * One claim. If someone else got there first (409, or 412 because the version moved) it says who has the task
 * now; the command has already refreshed the lists.
 */
export function ClaimButton({ task, onClaimed }: { task: Task; onClaimed?: () => void }) {
  const t = useTranslations('tasks');
  const toast = useToast();
  const claim = useClaim(task);
  const lost =
    claim.error instanceof ApiProblem && (claim.error.status === 409 || claim.error.status === 412);
  return (
    <div className="grid justify-items-end gap-2">
      <Button
        variant="primary"
        size="sm"
        busy={claim.isPending}
        onClick={() =>
          claim.mutate(undefined, {
            onSuccess: () => {
              toast(t('claimed'));
              onClaimed?.();
            },
          })
        }
      >
        {task.state === 'returned' ? t('again') : t('claim')}
      </Button>
      {lost && (
        <p role="alert" className="max-w-64 text-end text-sm text-waiting-fg">
          <strong>{`${t('lost')}.`}</strong>{' '}
          {task.owner ? t.rich('lostBy', { who: () => <Owner id={task.owner!} /> }) : t('lostUnknown')}
        </p>
      )}
    </div>
  );
}
