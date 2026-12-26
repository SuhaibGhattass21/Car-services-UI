'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { Word } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Decision } from '@/shared/ui/decision';
import { useToast } from '@/shared/ui/toast';
import { Votes } from '@/shared/ui/votes';
import { approvalsQuery, useVote } from './api';
import { hasVoted, seatsFor } from './seats';

interface On {
  target_type: string;
  target: string;
  /** The revision on screen. A vote counts only for this one. */
  revision: number;
  action: string;
}

/**
 * The two seats of a sensitive decision, and the buttons to vote. A person who has voted sees the other seat as
 * "Waiting for …" and no button. Put it on every record with a sensitive action (R-05).
 */
export function VotePanel({
  on,
  facts = [],
}: {
  on: On;
  facts?: { label: string; value: React.ReactNode }[];
}) {
  const t = useTranslations('approvals');
  const d = useTranslations('decision');
  const toast = useToast();
  const me = useSession().actor_id;
  const approvals = useQuery(approvalsQuery());
  const vote = useVote();
  const [deciding, setDeciding] = useState<'approve' | 'reject' | null>(null);

  // Finance, Technical, Ops and QC may vote but not read the list (403): they get the buttons without the seats.
  const unreadable = approvals.error instanceof ApiProblem && approvals.error.status === 403;
  const seats = seatsFor(approvals.data?.items ?? [], on);
  const voted = hasVoted(seats, me);
  const waiting =
    seats.manager.vote === 'empty' ? 'manager' : seats.superAdmin.vote === 'empty' ? 'superAdmin' : null;
  const open = !voted && !(seats.manager.vote !== 'empty' && seats.superAdmin.vote !== 'empty');

  return (
    <section aria-label={d('votes')} className="grid gap-3">
      {!unreadable && <Votes manager={seats.manager} superAdmin={seats.superAdmin} />}
      {unreadable && <p className="text-sm text-muted">{t('cannotSee')}</p>}
      {voted && waiting && (
        <p role="status" className="text-sm text-muted">
          {t('waitingFor', { seat: d(`seat.${waiting}`) })}
        </p>
      )}
      {open && (
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => setDeciding('approve')}>
            {t('approve')}
          </Button>
          <Button onClick={() => setDeciding('reject')}>{t('reject')}</Button>
        </div>
      )}
      {deciding && (
        <Decision
          open
          onOpenChange={(o) => !o && setDeciding(null)}
          title={t(deciding === 'approve' ? 'approveTitle' : 'rejectTitle')}
          facts={[
            { label: t('target'), value: <Named id={on.target} /> },
            { label: t('action'), value: <Word code={on.action} /> },
            { label: t('revision', { n: on.revision }), value: on.revision },
            ...facts,
          ]}
          confirm={t(deciding)}
          danger={deciding === 'reject'}
          reason={{ label: t('reason'), required: deciding === 'reject' }}
          command={vote}
          input={(reason) => ({ ...on, decision: deciding, ...(reason ? { reason } : {}) })}
          onDone={() => toast(t('voted'))}
        />
      )}
    </section>
  );
}
