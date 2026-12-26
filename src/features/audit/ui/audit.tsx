'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { useWord } from '@/shared/i18n/word';
import { formatDateTime } from '@/shared/lib/time';
import { Named } from '@/shared/names/named';
import { StaffPicker } from '@/shared/pickers/pickers';
import { staffQuery } from '@/shared/pickers/api';
import { Button } from '@/shared/ui/button';
import { Ref } from '@/shared/ui/data';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type AuditEvent, auditEventQuery, auditQuery } from '../api';
import { changesOf, show } from '../rules';

export function AuditPage() {
  const word = useWord();
  const t = useTranslations('audit');
  const locale = useLocale() as Locale;
  const state = useQueueState([]);
  const staff = useQuery(staffQuery());
  const [person, setPerson] = useState<string | null>(null);
  const actor = person ? staff.data?.items.find((s) => s.id === person)?.actor : undefined;
  const query = useQuery(auditQuery(actor, state.key));
  const columns: Column<AuditEvent>[] = [
    { id: 'time', header: t('time'), cell: (e) => formatDateTime(e.occurred, locale) },
    {
      id: 'actor',
      header: t('actor'),
      cell: (e) => (e.actor ? <Named id={e.actor} /> : t('anyone')),
    },
    { id: 'action', header: t('action'), cell: (e) => word(e.action) },
    {
      id: 'target',
      header: t('target'),
      cell: (e) => <Named id={e.target} />,
      priority: 'low',
    },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Field label={t('filterActor')} filter>
        <StaffPicker value={person} onChange={setPerson} />
      </Field>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(e) => `/settings/audit/${e.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}

function Copy({ value }: { value: string }) {
  const t = useTranslations('audit');
  const toast = useToast();
  return (
    <span className="flex items-center gap-2">
      <Ref>{value}</Ref>
      <Button
        size="sm"
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => toast(t('copied')));
        }}
      >
        {t('copy')}
      </Button>
    </span>
  );
}

export function AuditEventPage({ id }: { id: string }) {
  const word = useWord();
  const t = useTranslations('audit');
  const locale = useLocale() as Locale;
  const query = useQuery(auditEventQuery(id));
  return (
    <QueryView query={query} empty={t('empty')}>
      {(e) => {
        const rows = changesOf(e.before_data, e.after_data);
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={word(e.action)}
              status={<ToneBadge tone="neutral">{word(e.target_type)}</ToneBadge>}
              at={e.occurred}
            />
            <Section title={t('target')}>
              <Facts
                items={[
                  { label: t('time'), value: formatDateTime(e.occurred, locale) },
                  { label: t('action'), value: <Ref>{e.action}</Ref> },
                  { label: t('actor'), value: e.actor ? <Named id={e.actor} /> : t('anyone') },
                  { label: t('target'), value: <Named id={e.target} /> },
                  ...(e.reason ? [{ label: t('reason'), value: e.reason }] : []),
                  { label: t('correlation'), value: <Copy value={e.correlation} /> },
                ]}
              />
            </Section>
            <Section title={t('changes')}>
              {rows.length === 0 ? (
                <p className="text-muted">{t('noChanges')}</p>
              ) : (
                <table className="stack w-full text-start" aria-label={t('changes')}>
                  <thead>
                    <tr className="text-sm text-muted">
                      <th className="p-2 text-start font-semibold">{t('field')}</th>
                      <th className="p-2 text-start font-semibold">{t('before')}</th>
                      <th className="p-2 text-start font-semibold">{t('after')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.path} className="border-t border-line align-top">
                        <th scope="row" className="p-2 text-start font-semibold" dir="ltr">
                          {r.path}
                        </th>
                        <td data-label={t('before')} className="p-2">
                          {r.hidden ? (
                            <ToneBadge tone="neutral">{t('hidden')}</ToneBadge>
                          ) : (
                            <span dir="ltr">{show(r.before) || t('empty_value')}</span>
                          )}
                        </td>
                        <td data-label={t('after')} className="p-2">
                          {r.hidden ? (
                            <ToneBadge tone="neutral">{t('hidden')}</ToneBadge>
                          ) : (
                            <span dir="ltr">{show(r.now) || t('empty_value')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {rows.some((r) => r.hidden) && <p className="text-sm text-muted">{t('hiddenNote')}</p>}
            </Section>
            <Link className="w-fit underline" href={'/settings/audit' as Route}>
              {t('back')}
            </Link>
          </div>
        );
      }}
    </QueryView>
  );
}
