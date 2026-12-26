'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import type { Locale } from '@/shared/i18n/config';
import { formatInt } from '@/shared/lib/money';
import { formatDate } from '@/shared/lib/time';
import { About } from '@/shared/names/named';
import { Button } from '@/shared/ui/button';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { Facts, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { type Survey, surveysQuery } from '../api';
import { isLow, ratingSummary } from '../rules';

export function RatingsPage() {
  const t = useTranslations('support.ratings');
  const locale = useLocale() as Locale;
  const state = useQueueState([]);
  const query = useQuery(surveysQuery(state.key));
  const items = query.data?.items ?? [];
  const s = ratingSummary(items);
  const columns: Column<Survey>[] = [
    {
      id: 'job',
      header: t('job'),
      cell: (x) => <About id={x.job} />,
    },
    {
      id: 'score',
      header: t('score'),
      cell: (x) =>
        typeof x.score === 'number' ? (
          <span className="flex items-center gap-2">
            <strong>{formatInt(x.score, locale)}</strong>{' '}
            <span className="text-sm text-muted">{t('outOf')}</span>
            {isLow(x) && <ToneBadge tone="danger">{t('low')}</ToneBadge>}
          </span>
        ) : (
          <span className="text-muted">{t('unanswered')}</span>
        ),
    },
    {
      id: 'comment',
      header: t('comment'),
      cell: (x) => x.comments ?? <span className="text-muted">{t('noComment')}</span>,
      priority: 'low',
    },
    { id: 'invited', header: t('invited'), cell: (x) => formatDate(x.invited, locale), priority: 'low' },
    {
      id: 'case',
      header: '',
      cell: (x) =>
        isLow(x) ? (
          <Button asChild size="sm">
            <Link href={`/support?job=${x.job}` as Route}>{t('openCase')}</Link>
          </Button>
        ) : null,
    },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <p className="text-muted">{t('help')}</p>
      <Section title={t('average')}>
        <Facts
          items={[
            { label: t('answers'), value: formatInt(s.answered, locale) },
            { label: t('waiting'), value: formatInt(s.waiting, locale) },
            {
              label: t('average'),
              value:
                s.average === null ? (
                  t('noRate')
                ) : (
                  <span className="flex items-center gap-2">
                    <strong>
                      {new Intl.NumberFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
                        maximumFractionDigits: 1,
                      }).format(s.average)}
                    </strong>
                    <ToneBadge tone={s.provisional ? 'waiting' : 'success'}>
                      {s.provisional ? t('provisional') : t('final')}
                    </ToneBadge>
                  </span>
                ),
            },
          ]}
        />
      </Section>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(x) => `/jobs/${x.job}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}
