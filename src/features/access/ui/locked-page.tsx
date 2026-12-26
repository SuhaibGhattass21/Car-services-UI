'use client';

import { useQuery } from '@tanstack/react-query';
import { Clock, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { useProblemText } from '@/shared/i18n/problem';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { TextArea } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { Art } from '@/shared/ui/picture';
import { useToast } from '@/shared/ui/toast';
import { accessRequestsQuery, useAskAccess } from '../api';

/** A page of the person's own department that nobody has turned on for them. They ask here; the head answers. */
export function LockedPage({ page, name }: { page: string; name: string }) {
  const t = useTranslations('page');
  const words = useProblemText();
  const toast = useToast();
  const me = useSession();
  const [reason, setReason] = useState('');
  const requests = useQuery(accessRequestsQuery());
  const ask = useAskAccess();
  const last = requests.data?.items
    .filter((r) => r.person === me.actor_id && r.page === page)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  const waiting = last?.state === 'pending';
  const head = me.roles.includes('Manager');
  return (
    <div className="grid gap-6">
      <PageTitle>{name}</PageTitle>
      <section className="grid items-center gap-8 rounded-card border border-line bg-surface p-6 shadow-card md:grid-cols-[14rem_1fr] md:p-10">
        <Art name="lock" size={224} float eager className="mx-auto max-md:size-40" />
        <div className="grid max-w-xl gap-4">
          <h2 className="text-xl font-semibold">{t('lockedTitle')}</h2>
          <p className="text-muted">
            {t('lockedHelp', { who: head ? t('lockedWhoOwner') : t('lockedWhoHead') })}
          </p>
          {waiting ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-md bg-waiting-bg px-4 py-3 font-semibold text-waiting-fg"
            >
              <Clock aria-hidden className="size-5" />
              {t('lockedWaiting')}
            </p>
          ) : (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                ask.mutate({ page, reason: reason.trim() }, { onSuccess: () => toast(t('lockedSent')) });
              }}
            >
              {last?.state === 'rejected' && <p className="text-sm text-danger-fg">{t('lockedRefused')}</p>}
              <Field label={t('lockedReason')} hint={t('lockedReasonHint')} required>
                <TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              {ask.error && (
                <p role="alert" className="text-sm text-danger-fg">
                  {words(ask.error)}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                <Button type="submit" variant="primary" busy={ask.isPending} disabled={!reason.trim()}>
                  <Send aria-hidden className="size-4 rtl:-scale-x-100" />
                  {t('lockedAsk')}
                </Button>
                <Button asChild variant="quiet">
                  <Link href="/">{t('homeLink')}</Link>
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
