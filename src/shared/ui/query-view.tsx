'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { Loader } from '@/shared/brand/loader';
import { Button } from './button';
import { Age } from './data';
import { Denied, Empty, Failed } from './page-state';

const isEmpty = (data: unknown) => {
  const list = Array.isArray(data) ? data : (data as { items?: unknown } | null)?.items;
  return Array.isArray(list) && list.length === 0;
};

/** First loads under 300ms show nothing, so a fast answer never flashes a skeleton. */
function useAfter(ms: number, on: boolean) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setLate(true), ms);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [ms, on]);
  return late && on;
}

/**
 * The one place a query becomes a screen: loading, empty, failed, denied, stale or ready.
 * `empty` is the sentence (or a node, to add an action). `skeleton` has the shape of the content.
 */
export function QueryView<T>({
  query,
  empty,
  skeleton,
  children,
}: {
  query: UseQueryResult<T>;
  empty: ReactNode;
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const t = useTranslations('page');
  const waiting = useAfter(300, query.isPending);

  if (query.isPending)
    return (
      <div aria-busy="true" className="min-h-24">
        {waiting && (
          <div className="grid gap-4">
            <Loader label={t('loading')} />
            {skeleton ?? <Skeleton />}
          </div>
        )}
      </div>
    );
  if (query.data === undefined) {
    const status = query.error instanceof ApiProblem ? query.error.status : 0;
    return status === 403 || status === 404 ? (
      <Denied />
    ) : (
      <Failed problem={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (isEmpty(query.data) && !query.isError)
    return typeof empty === 'string' ? <Empty>{empty}</Empty> : empty;
  return (
    // Arrives once, when the skeleton is replaced. A refetch keeps the same element, so a poll never replays it.
    <div className="fade grid gap-4">
      {query.isError && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-waiting-bg px-4 py-2 text-sm text-waiting-fg"
        >
          <span>
            {t.rich('updated', { age: () => <Age at={new Date(query.dataUpdatedAt).toISOString()} /> })}
          </span>
          <Button size="sm" busy={query.isFetching} onClick={() => void query.refetch()}>
            {t('retry')}
          </Button>
        </div>
      )}
      {children(query.data)}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-3" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="shimmer h-14 rounded-md" />
      ))}
    </div>
  );
}
