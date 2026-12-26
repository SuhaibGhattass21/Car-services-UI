'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { targetRoute } from '@/domain/targets';
import { useWord } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/page-state';
import { PageTitle } from '@/shared/ui/page-title';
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
  const word = useWord();
  const me = useSession().actor_id;
  const query = useQuery(approvalsQuery());
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Tabs />
      <QueryView query={query} empty={t('emptyWaiting')}>
        {(page) => {
          const rows = waitingFor(page.items, me);
          if (!rows.length) return <Empty>{t('emptyWaiting')}</Empty>;
          return (
            <ul className="grid gap-2">
              {rows.map((r) => {
                const route = targetRoute(r.target_type, r.target);
                return (
                  <li
                    key={r.key}
                    className="rise flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-4 shadow-card"
                  >
                    <div className="grid min-w-0 gap-3">
                      <div className="grid gap-0.5">
                        <span className="text-lg font-semibold">{word(r.action)}</span>
                        <span className="text-sm text-muted">
                          {word(r.target_type)} · {t('revision', { n: r.revision })}
                        </span>
                      </div>
                      <Named id={r.target} detail />
                    </div>
                    <span className="ms-auto flex items-center gap-2 text-sm text-muted">
                      {t('by')} <Named id={r.by} className="text-ink" />
                    </span>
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
