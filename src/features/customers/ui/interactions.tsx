'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { formatDate, formatDateTime } from '@/shared/lib/time';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Decision } from '@/shared/ui/decision';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type Interaction, type InteractionFilters, interactionsQuery, useCompleteFollowUp } from '../api';
import { mayComplete, pendingFollowUps } from '../rules';

function Row({ i, locale, action }: { i: Interaction; locale: Locale; action?: React.ReactNode }) {
  const t = useTranslations('customers.contacts');
  return (
    <li className="grid gap-1 rounded-md border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">
          {t(`channels.${i.channel}`)} · {t(`directions.${i.direction}`)}
        </span>
        <span className="flex items-center gap-2">
          {i.visibility === 'team' && <ToneBadge tone="neutral">{t('team')}</ToneBadge>}
          <span className="text-sm text-muted">{formatDateTime(i.occurred, locale)}</span>
        </span>
      </div>
      <p>{i.summary}</p>
      <p className="text-sm text-muted">{i.outcome}</p>
      {i.visibility === 'team' && <p className="text-sm font-semibold">{t('teamOnly')}</p>}
      {action}
    </li>
  );
}

export function ContactsPage({ customer }: { customer: string }) {
  const t = useTranslations('customers.contacts');
  const locale = useLocale() as Locale;
  const query = useQuery(interactionsQuery({ customer }));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('forCustomer')}</PageTitle>
        <Link className="underline" href={`/customers/${customer}` as Route}>
          {t('back')}
        </Link>
      </div>
      <p className="text-sm text-muted">{t('logHint')}</p>
      <QueryView query={query} empty={t('empty')}>
        {(page) => (
          <ul className="grid gap-2">
            {page.items.map((i) => (
              <Row key={i.id} i={i} locale={locale} />
            ))}
          </ul>
        )}
      </QueryView>
    </div>
  );
}

function Complete({ i, onClose }: { i: Interaction; onClose: () => void }) {
  const t = useTranslations('customers.contacts');
  const toast = useToast();
  const complete = useCompleteFollowUp(i);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('completeTitle')}
      facts={[
        { label: t('summary'), value: i.summary },
        { label: 'v', value: i.version },
      ]}
      confirm={t('complete')}
      reason={{ label: t('outcome'), required: true }}
      command={complete}
      input={(outcome) => ({ outcome })}
      onDone={() => toast(t('completed'))}
    />
  );
}

export function FollowUpsPage() {
  const t = useTranslations('customers.contacts');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const filters: InteractionFilters = {};
  const query = useQuery(interactionsQuery(filters));
  const [acting, setActing] = useState<Interaction | null>(null);
  return (
    <div className="grid gap-6">
      <PageTitle>{t('followUps')}</PageTitle>
      <p className="text-muted">{t('followHelp')}</p>
      <QueryView query={query} empty={t('noFollow')}>
        {(page) => {
          const pending = pendingFollowUps(page.items).sort((a, b) =>
            (a.follow_up ?? '').localeCompare(b.follow_up ?? ''),
          );
          const days = [...new Set(pending.map((i) => formatDate(i.follow_up!, locale)))];
          if (pending.length === 0) return <p className="text-muted">{t('noFollow')}</p>;
          return days.map((day) => (
            <Section key={day} title={day}>
              <ul className="grid gap-2">
                {pending
                  .filter((i) => formatDate(i.follow_up!, locale) === day)
                  .map((i) => (
                    <Row
                      key={i.id}
                      i={i}
                      locale={locale}
                      action={
                        mayComplete(roles) ? (
                          <div>
                            <Button size="sm" onClick={() => setActing(i)}>
                              {t('complete')}
                            </Button>
                          </div>
                        ) : undefined
                      }
                    />
                  ))}
              </ul>
            </Section>
          ));
        }}
      </QueryView>
      {acting && <Complete i={acting} onClose={() => setActing(null)} />}
    </div>
  );
}
