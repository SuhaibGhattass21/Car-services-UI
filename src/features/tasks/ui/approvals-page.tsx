'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { targetRoute } from '@/domain/targets';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Ref } from '@/shared/ui/data';
import { QueryView } from '@/shared/ui/query-view';
import { RouteTabs } from '@/shared/ui/record';
import { type Approval, approvalsQuery } from '@/shared/approvals/api';

interface Waiting {
  key: string;
  target_type: string;
  target: string;
  revision: number;
  action: string;
  by: string;
}

/**
 * What waits for my seat: a decision on the current revision with exactly one vote, an approval, from someone else.
 * (The contract has no "waiting for me" operation: backend-questions Q20.)
 */
export function waitingFor(votes: Approval[], me: string): Waiting[] {
  const groups = new Map<string, Approval[]>();
  for (const v of votes) {
    const key = `${v.target_type}|${v.target}|${v.action}`;
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }
  return [...groups.entries()].flatMap(([key, all]) => {
    const latest = Math.max(...all.map((v) => v.revision));
    const now = all.filter((v) => v.revision === latest);
    const seats = new Set(now.map((v) => (v.capacity === 'super' ? 'super' : 'manager')));
    const [first] = now;
    if (!first || seats.size !== 1 || now.some((v) => v.decision === 'reject' || v.voter === me)) return [];
    return [
      {
        key,
        target_type: first.target_type,
        target: first.target,
        revision: latest,
        action: first.action,
        by: first.voter,
      },
    ];
  });
}

export function Tabs() {
  const t = useTranslations('approvals');
  return (
    <RouteTabs
      tabs={[
        { href: '/approvals', label: t('approvalsTab') },
        { href: '/approvals/exceptions', label: t('exceptionsTab') },
      ]}
    />
  );
}

export function ApprovalsPage() {
  const t = useTranslations('approvals');
  const me = useSession().actor_id;
  const query = useQuery(approvalsQuery());
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <Tabs />
      <QueryView query={query} empty={t('emptyWaiting')}>
        {(page) => {
          const rows = waitingFor(page.items, me);
          if (!rows.length) return <p className="text-muted">{t('emptyWaiting')}</p>;
          return (
            <ul className="grid gap-2">
              {rows.map((r) => {
                const route = targetRoute(r.target_type, r.target);
                return (
                  <li
                    key={r.key}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-4"
                  >
                    <div className="grid gap-1">
                      <span className="font-semibold">{r.action}</span>
                      <span className="text-sm text-muted">
                        <Ref>{`${r.target_type} ${r.target}`}</Ref> · {t('revision', { n: r.revision })} ·{' '}
                        {t('by')} <Ref>{r.by}</Ref>
                      </span>
                    </div>
                    {route && (
                      <Button asChild>
                        <Link href={route as Route}>{t('review')}</Link>
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          );
        }}
      </QueryView>
    </div>
  );
}
