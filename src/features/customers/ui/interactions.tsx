'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/shared/i18n/config';
import { formatDate, formatDateTime } from '@/shared/lib/time';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Interaction,
  type InteractionFilters,
  interactionsQuery,
  useCompleteFollowUp,
  useLogContact,
} from '../api';
import { type Context, contextOf, mayComplete, mayLogContact, opensEntry, pendingFollowUps } from '../rules';

function Entry({ context, onClose }: { context: Context; onClose: () => void }) {
  const t = useTranslations('customers.contacts');
  const toast = useToast();
  const log = useLogContact();
  const [v, setV] = useState({
    channel: 'phone' as Interaction['channel'],
    direction: 'inbound' as Interaction['direction'],
    summary: '',
    outcome: '',
    visibility: 'related' as Interaction['visibility'],
  });
  const [occurred, setOccurred] = useState<string | null>(new Date().toISOString());
  const [follow, setFollow] = useState<string | null>(null);
  const about = context.customer ? 'customer' : context.request ? 'request' : context.job ? 'job' : 'none';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('logTitle')}
      facts={[{ label: t('about'), value: t(`aboutKinds.${about}`) }]}
      confirm={t('log')}
      command={log}
      input={() => ({
        ...context,
        channel: v.channel,
        direction: v.direction,
        occurred: occurred!,
        summary: v.summary.trim(),
        outcome: v.outcome.trim(),
        visibility: v.visibility,
        ...(follow ? { follow_up: follow } : {}),
      })}
      ready={!!v.summary.trim() && !!v.outcome.trim() && !!occurred}
      onDone={() => toast(t('logged'))}
    >
      <div className="sm:grid-cols-2 grid gap-3">
        <Field label={t('channel')} required>
          <Select
            bare
            value={v.channel}
            onChange={(c) => setV({ ...v, channel: c as Interaction['channel'] })}
            options={(['phone', 'app', 'whatsapp'] as const).map((c) => ({
              value: c,
              label: t(`channels.${c}`),
            }))}
          />
        </Field>
        <Field label={t('direction')} required>
          <Select
            bare
            value={v.direction}
            onChange={(d) => setV({ ...v, direction: d as Interaction['direction'] })}
            options={(['inbound', 'outbound'] as const).map((d) => ({
              value: d,
              label: t(`directions.${d}`),
            }))}
          />
        </Field>
      </div>
      <Field label={t('occurred')} required>
        <DateTimeInput value={occurred} onChange={setOccurred} />
      </Field>
      <Field label={t('summary')} required>
        <TextArea value={v.summary} onChange={(e) => setV({ ...v, summary: e.target.value })} />
      </Field>
      <Field label={t('outcome')} required>
        <TextInput value={v.outcome} onChange={(e) => setV({ ...v, outcome: e.target.value })} />
      </Field>
      <Field label={t('followUp')}>
        <DateTimeInput value={follow} onChange={setFollow} />
      </Field>
      <Field label={t('visibility')} required>
        <Select
          bare
          value={v.visibility}
          onChange={(x) => setV({ ...v, visibility: x as Interaction['visibility'] })}
          options={(['related', 'team'] as const).map((x) => ({ value: x, label: t(`visibilities.${x}`) }))}
        />
      </Field>
      {v.visibility === 'team' && (
        <p role="note" className="text-sm font-semibold">
          {t('teamOnly')}
        </p>
      )}
    </Decision>
  );
}

/** The quick entry, opened from any page by the C key or its button. It knows the customer, request or job on screen. */
export function QuickContact() {
  const t = useTranslations('customers.contacts');
  const roles = useSession().roles;
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!mayLogContact(roles)) return;
    const onKey = (e: KeyboardEvent) => {
      if (opensEntry(e, e.target as HTMLElement | null, !!document.querySelector('[role="dialog"]'))) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [roles]);
  if (!mayLogContact(roles)) return null;
  return (
    <>
      <Button
        size="sm"
        className="fixed end-4 bottom-4 z-20 print:hidden"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="C"
      >
        {t('log')}
      </Button>
      {open && <Entry context={contextOf(path)} onClose={() => setOpen(false)} />}
    </>
  );
}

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
        <h1 className="text-3xl font-bold">{t('forCustomer')}</h1>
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
      <h1 className="text-3xl font-bold">{t('followUps')}</h1>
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
