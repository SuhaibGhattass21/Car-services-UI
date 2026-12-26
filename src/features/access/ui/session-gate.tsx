'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect } from 'react';
import { everything } from '@/domain/roles';
import { ApiProblem } from '@/shared/api/problem';
import { handleUnauthorized } from '@/shared/api/unauthorized';
import { Loader } from '@/shared/brand/loader';
import { SessionProvider } from '@/shared/session';
import { Offline } from '@/shared/ui/page-state';
import { sessionQuery, useRefreshSession } from '../api';

const LEAD = 60_000;

/** Refresh shortly before expiry, in one tab only: the other tabs find the lock taken and do nothing. */
function useRefreshBeforeExpiry(expiresAt: string | undefined) {
  const refresh = useRefreshSession();
  useEffect(() => {
    if (!expiresAt) return;
    const wait = Math.max(Date.parse(expiresAt) - Date.now() - LEAD, 5_000);
    const timer = setTimeout(() => {
      const run = () => refresh.mutate();
      if (navigator.locks)
        void navigator.locks.request(
          'autoserve-session-refresh',
          { ifAvailable: true },
          (lock) => lock && run(),
        );
      else run();
    }, wait);
    return () => clearTimeout(timer);
    // `refresh` changes identity on every render; only a new expiry restarts the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);
}

/**
 * Nothing under it renders until the session is known, so a person never sees a screen (or a flash of one)
 * they may not use. Signed out goes to sign-in; any later 401 does the same and empties the cache.
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const t = useTranslations('page');
  const client = useQueryClient();
  const session = useQuery(sessionQuery());
  useRefreshBeforeExpiry(session.data?.expires_at);

  const signedOut = session.error instanceof ApiProblem && session.error.status === 401;
  useEffect(() => {
    if (signedOut) handleUnauthorized(client);
  }, [signedOut, client]);

  if (session.data) return <SessionProvider session={everything(session.data)}>{children}</SessionProvider>;
  if (session.isError && !signedOut)
    return (
      <main className="mx-auto grid min-h-dvh w-full max-w-2xl content-center p-4">
        <Offline onRetry={() => void session.refetch()} />
      </main>
    );
  return (
    <div className="grid min-h-dvh place-items-center">
      <Loader label={t('loading')} />
    </div>
  );
}
