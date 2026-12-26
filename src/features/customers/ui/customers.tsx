'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { useWord } from '@/shared/i18n/word';
import { formatDate } from '@/shared/lib/time';
import { toE164 } from '@/shared/lib/phone';
import { Pictured } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { usePlates, VehicleCell } from '@/shared/pickers/vehicle-cell';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { TextInput } from '@/shared/ui/controls';
import { Age, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Customer,
  contactKey,
  contactQuery,
  customerJobsQuery,
  customerQuery,
  customerRequestsQuery,
  customersQuery,
  ownershipsQuery,
  useDeactivate,
  useRegister,
} from '../api';
import {
  currentCars,
  isId,
  mayDeactivate,
  mayReadContact,
  mayRegister,
  openJobs,
  openRequests,
} from '../rules';

function Register({ onClose }: { onClose: () => void }) {
  const t = useTranslations('customers');
  const toast = useToast();
  const register = useRegister();
  const [v, setV] = useState({ name: '', phone: '', email: '', challenge: '' });
  const phone = toE164(v.phone);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('registerTitle')}
      facts={[]}
      confirm={t('register')}
      command={register}
      input={() => ({
        full_name: v.name.trim(),
        phone: phone!,
        challenge_id: v.challenge.trim(),
        ...(v.email.trim() ? { email: v.email.trim() } : {}),
      })}
      ready={!!v.name.trim() && !!phone && isId(v.challenge)}
      onDone={() => toast(t('registered_done'))}
    >
      <p className="text-sm text-muted">{t('registerHelp')}</p>
      <Field label={t('fullName')} required>
        <TextInput value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label={t('phone')} required>
        <TextInput
          dir="ltr"
          autoComplete="off"
          value={v.phone}
          onChange={(e) => setV({ ...v, phone: e.target.value })}
        />
      </Field>
      <Field label={t('email')}>
        <TextInput dir="ltr" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
      </Field>
      <Field label={t('challenge')} hint={t('challengeHelp')} required>
        <TextInput
          dir="ltr"
          autoComplete="off"
          value={v.challenge}
          onChange={(e) => setV({ ...v, challenge: e.target.value })}
        />
      </Field>
    </Decision>
  );
}

export function CustomersPage() {
  const t = useTranslations('customers');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const state = useQueueState([]);
  const query = useQuery(customersQuery(state.key));
  const [adding, setAdding] = useState(false);
  const columns: Column<Customer>[] = [
    {
      id: 'name',
      header: t('name'),
      cell: (c) => (
        <Pictured id={c.id} round>
          {c.full_name}
        </Pictured>
      ),
    },
    { id: 'source', header: t('source'), cell: (c) => t(`sources.${c.source}`), priority: 'low' },
    {
      id: 'registered',
      header: t('registered'),
      cell: (c) => formatDate(c.registered_at, locale),
      priority: 'low',
    },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayRegister(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('register')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(c) => `/customers/${c.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Register onClose={() => setAdding(false)} />}
    </div>
  );
}

/** The phone number: asked for, shown, and thrown away when hidden or when the page is left (R-23). */
function Phone({ id }: { id: string }) {
  const t = useTranslations('customers');
  const client = useQueryClient();
  const [show, setShow] = useState(false);
  const contact = useQuery({ ...contactQuery(id), enabled: show });
  useEffect(() => () => client.removeQueries({ queryKey: contactKey(id) }), [client, id]);
  return (
    <Section title={t('contact')}>
      <p className="text-sm text-muted">{t('phoneHelp')}</p>
      {show && contact.data ? (
        <p className="flex items-center gap-3">
          <Ref>{contact.data.phone}</Ref>
        </p>
      ) : (
        <p className="text-muted">{t('phoneNone')}</p>
      )}
      <div>
        <Button
          onClick={() => {
            if (show) client.removeQueries({ queryKey: contactKey(id) });
            setShow(!show);
          }}
        >
          {show ? t('hidePhone') : t('showPhone')}
        </Button>
      </div>
    </Section>
  );
}

function Deactivate({ c, onClose }: { c: Customer; onClose: () => void }) {
  const word = useWord();
  const t = useTranslations('customers');
  const toast = useToast();
  const deactivate = useDeactivate(c);
  const [kase, setKase] = useState('');
  const known = ['job_open', 'balance_due', 'review_missing'] as const;
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('deactivateTitle')}
      facts={[
        { label: t('customer'), value: c.full_name },
        { label: 'v', value: c.version },
      ]}
      confirm={t('deactivate')}
      danger
      command={deactivate}
      input={() => ({ case_id: kase.trim() })}
      ready={isId(kase)}
      blocker={({ code, department }) =>
        `${(known as readonly string[]).includes(code) ? t(`blockers.${code as (typeof known)[number]}`) : word(code)}${department ? ` · ${department}` : ''}`
      }
      onDone={() => toast(t('deactivated'))}
    >
      <p className="text-sm text-muted">{t('deactivateHelp')}</p>
      <Field label={t('case')} hint={t('caseHelp')} required>
        <RecordPicker kind="case" value={kase} onChange={setKase} />
      </Field>
    </Decision>
  );
}

export function CustomerPage({ id }: { id: string }) {
  const t = useTranslations('customers');
  const tc = useTranslations('customers.contacts');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const customer = useQuery(customerQuery(id));
  const cars = useQuery(ownershipsQuery(id));
  const requests = useQuery(customerRequestsQuery(id));
  const jobs = useQuery(customerJobsQuery(id));
  const plates = usePlates();
  const [asking, setAsking] = useState(false);
  return (
    <QueryView query={customer} empty={t('empty')}>
      {(c) => (
        <div className="grid gap-6">
          <RecordHeader
            reference={c.full_name}
            subject={c.id}
            at={c.registered_at}
            actions={
              mayDeactivate(roles)
                ? [
                    {
                      id: 'deactivate',
                      label: t('deactivate'),
                      onSelect: () => setAsking(true),
                      danger: true,
                    },
                  ]
                : []
            }
          />
          <Section title={t('customer')}>
            <Facts
              items={[
                { label: t('source'), value: t(`sources.${c.source}`) },
                { label: t('registered'), value: formatDate(c.registered_at, locale) },
              ]}
            />
          </Section>
          {mayReadContact(roles) && <Phone id={c.id} />}
          {mayReadContact(roles) && (
            <Link className="w-fit text-sm underline" href={`/customers/${c.id}/contacts` as Route}>
              {tc('title')}
            </Link>
          )}
          <Section title={t('cars')}>
            <QueryView query={cars} empty={t('noCars')}>
              {(page) => (
                <ul className="grid gap-2">
                  {currentCars(page.items, Date.now()).map((o) => (
                    <li
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                    >
                      <VehicleCell id={o.vehicle} plates={plates} />
                      <span className="text-sm text-muted">
                        {t('since')} {formatDate(o.starts, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Section>
          <Section title={t('requests')}>
            <QueryView query={requests} empty={t('noRequests')}>
              {(page) => (
                <ul className="grid gap-2">
                  {openRequests(page.items).length === 0 && <li className="text-muted">{t('noRequests')}</li>}
                  {openRequests(page.items).map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                    >
                      <Link href={`/requests/${r.id}` as Route} className="font-semibold">
                        <Ref>{r.ref}</Ref>
                      </Link>
                      <StatusBadge entity="request" state={r.state} />
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Section>
          <Section title={t('jobs')}>
            <QueryView query={jobs} empty={t('noJobs')}>
              {(page) => (
                <ul className="grid gap-2">
                  {openJobs(page.items).map((j) => (
                    <li
                      key={j.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                    >
                      <Link href={`/jobs/${j.id}` as Route} className="font-semibold">
                        <Ref>{j.ref}</Ref>
                      </Link>
                      <span className="flex items-center gap-2">
                        <StatusBadge entity="job" state={j.state} />
                        <Age at={j.created_at} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Section>
          {asking && <Deactivate c={c} onClose={() => setAsking(false)} />}
        </div>
      )}
    </QueryView>
  );
}
