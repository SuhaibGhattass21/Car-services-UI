'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import type { Locale } from '@/shared/i18n/config';
import { formatDateTime } from '@/shared/lib/time';
import { Button } from '@/shared/ui/button';
import { QueryView } from '@/shared/ui/query-view';
import { useToast } from '@/shared/ui/toast';
import { sessionsQuery, useRevokeSession } from '../api';

interface Row {
  id: string;
  device: string;
  created_at: string;
  expires_at: string;
  mfa_at?: string;
  /** Not in the contract yet (backend-questions Q16): shown if the server sends it. */
  current?: boolean;
}

function EndButton({ id, label, done }: { id: string; label: string; done: string }) {
  const revoke = useRevokeSession(id);
  const toast = useToast();
  return (
    <Button
      size="sm"
      busy={revoke.isPending}
      onClick={() => revoke.mutate(undefined, { onSuccess: () => toast(done) })}
    >
      {label}
    </Button>
  );
}

/** The signed-in person's own sessions: device, when it started, when it ends, with a way to end each one. */
export function Sessions() {
  const t = useTranslations('account');
  const locale = useLocale() as Locale;
  const sessions = useQuery(sessionsQuery());
  return (
    <QueryView query={sessions} empty={t('empty')}>
      {(page) => (
        <ul className="grid gap-3">
          {(page.items as Row[]).map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-4"
            >
              <div className="grid gap-0.5">
                <span className="font-semibold">
                  {s.device}
                  {s.current && (
                    <span className="ms-2 rounded-full bg-success-bg px-2.5 py-0.5 text-xs font-medium text-success-fg">
                      {t('thisDevice')}
                    </span>
                  )}
                </span>
                <span className="text-sm text-muted">
                  {t('started', { time: formatDateTime(s.created_at, locale) })} ·{' '}
                  {t('ends', { time: formatDateTime(s.expires_at, locale) })}
                </span>
              </div>
              {!s.current && <EndButton id={s.id} label={t('end')} done={t('ended')} />}
            </li>
          ))}
        </ul>
      )}
    </QueryView>
  );
}
