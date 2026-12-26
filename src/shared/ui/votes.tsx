'use client';

import { CircleCheck, CircleX, Hourglass } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Named } from '@/shared/names/named';
import { ToneBadge } from './status';

export type Vote = 'empty' | 'approved' | 'rejected';

const tone = { empty: 'neutral', approved: 'success', rejected: 'danger' } as const;
const icon = { empty: Hourglass, approved: CircleCheck, rejected: CircleX } as const;

/** Two seats, two different people (R-05). A new revision clears both: pass `empty` again. */
export function Votes({
  manager,
  superAdmin,
}: {
  manager: { vote: Vote; by?: string };
  superAdmin: { vote: Vote; by?: string };
}) {
  const t = useTranslations('decision');
  const seats = [
    ['manager', manager],
    ['superAdmin', superAdmin],
  ] as const;
  return (
    <ul aria-label={t('votes')} className="grid gap-2 md:grid-cols-2">
      {seats.map(([seat, { vote, by }]) => (
        <li key={seat} className="grid gap-1 rounded-md border border-line bg-surface p-3">
          <span className="text-sm text-muted">{t(`seat.${seat}`)}</span>
          <span className="justify-self-start">
            <ToneBadge tone={tone[vote]} icon={icon[vote]}>
              {t(`vote.${vote}`)}
            </ToneBadge>
          </span>
          {by && <span className="text-sm">{/^[0-9a-f-]{36}$/.test(by) ? <Named id={by} /> : by}</span>}
        </li>
      ))}
    </ul>
  );
}
