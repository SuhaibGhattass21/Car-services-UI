'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { useWord } from '@/shared/i18n/word';
import { formatDate, formatDateTime } from '@/shared/lib/time';
import { Named, useNames } from '@/shared/names/named';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Delivery,
  custodyHeldQuery,
  deliveriesQuery,
  linkedJobsQuery,
  returnPacketsQuery,
  useCreateDelivery,
  useOutcome,
} from '../api';
import { type Outcome, byDay, outcomesOf } from '../rules';

const states = ['planned', 'rescheduled', 'failed', 'completed'] as const;
const known = ['return_not_verified', 'job_unsettled'] as const;

function Act({ d, event, onClose }: { d: Delivery; event: Outcome; onClose: () => void }) {
  const t = useTranslations('custody.deliveries');
  const toast = useToast();
  const locale = useLocale() as Locale;
  const outcome = useOutcome(d);
  const packets = useQuery({ ...returnPacketsQuery(d.custody), enabled: event === 'complete' });
  const returns = (packets.data?.items ?? []).filter((h) => h.kind === 'return');
  const [packet, setPacket] = useState('');
  const [planned, setPlanned] = useState<string | null>(null);
  const plainWord = useWord();
  const word = (code: string) =>
    (known as readonly string[]).includes(code)
      ? t(`blockers.${code as (typeof known)[number]}`)
      : plainWord(code);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(`titles.${event}`)}
      facts={[
        { label: t('method'), value: t(`methods.${d.method}`) },
        { label: t('place'), value: d.location },
        { label: t('recipient'), value: d.recipient },
        { label: 'v', value: d.version },
      ]}
      confirm={t(`events.${event}`)}
      danger={event === 'fail'}
      reason={event === 'fail' ? { label: t('reason'), required: true } : undefined}
      command={outcome}
      input={(reason) =>
        event === 'fail'
          ? { event, reason }
          : event === 'reschedule'
            ? { event, planned: planned! }
            : { event, ...(packet ? { handover: packet } : {}) }
      }
      ready={event === 'reschedule' ? !!planned : true}
      blocker={({ code, department }) => `${word(code)}${department ? ` · ${department}` : ''}`}
      onDone={() => toast(t('done'))}
    >
      {event === 'reschedule' && (
        <Field label={t('planned')} required>
          <DateTimeInput value={planned} onChange={setPlanned} />
        </Field>
      )}
      {event === 'complete' && (
        <Field label={t('packet')}>
          <Select
            bare
            value={packet}
            onChange={setPacket}
            placeholder={returns.length ? undefined : t('packetNone')}
            options={returns.map((h) => ({
              value: h.id,
              label: `${formatDateTime(h.captured, locale)} · ${h.location}`,
            }))}
          />
        </Field>
      )}
    </Decision>
  );
}

function Plan({ onClose }: { onClose: () => void }) {
  const t = useTranslations('custody.deliveries');
  const toast = useToast();
  const create = useCreateDelivery();
  const chains = useQuery(custodyHeldQuery());
  const nameOf = useNames((chains.data?.items ?? []).map((c) => c.vehicle));
  const [custody, setCustody] = useState('');
  const chain = custody || chains.data?.items[0]?.id || '';
  const jobs = useQuery({ ...linkedJobsQuery(chain), enabled: !!chain });
  const [job, setJob] = useState('');
  const [v, setV] = useState({ method: 'collection' as Delivery['method'], location: '', recipient: '' });
  const [planned, setPlanned] = useState<string | null>(null);
  const jobId = job || jobs.data?.items[0]?.id || '';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('newTitle')}
      facts={[]}
      confirm={t('new')}
      command={create}
      input={() => ({
        custody: chain,
        job: jobId,
        method: v.method,
        location: v.location.trim(),
        recipient: v.recipient.trim(),
        planned: planned!,
      })}
      ready={!!chain && !!jobId && !!v.location.trim() && !!v.recipient.trim() && !!planned}
      onDone={() => toast(t('created'))}
    >
      <Field label={t('chain')} required>
        <Select
          bare
          value={chain}
          onChange={setCustody}
          options={(chains.data?.items ?? []).map((c) => ({ value: c.id, label: nameOf(c.vehicle) }))}
        />
      </Field>
      <Field label={t('job')} required>
        <Select
          bare
          value={jobId}
          onChange={setJob}
          options={(jobs.data?.items ?? []).map((j) => ({ value: j.id, label: j.ref }))}
        />
      </Field>
      <Field label={t('method')} required>
        <Select
          bare
          value={v.method}
          onChange={(m) => setV({ ...v, method: m as Delivery['method'] })}
          options={(['collection', 'home'] as const).map((m) => ({ value: m, label: t(`methods.${m}`) }))}
        />
      </Field>
      <Field label={t('place')} required>
        <TextInput value={v.location} onChange={(e) => setV({ ...v, location: e.target.value })} />
      </Field>
      <Field label={t('recipient')} required>
        <TextInput value={v.recipient} onChange={(e) => setV({ ...v, recipient: e.target.value })} />
      </Field>
      <Field label={t('planned')} required>
        <DateTimeInput value={planned} onChange={setPlanned} />
      </Field>
    </Decision>
  );
}

export function DeliveriesPage() {
  const t = useTranslations('custody.deliveries');
  const locale = useLocale() as Locale;
  const [state, setState] = useState('');
  const [acting, setActing] = useState<{ d: Delivery; event: Outcome } | null>(null);
  const [planning, setPlanning] = useState(false);
  const query = useQuery(deliveriesQuery((state || undefined) as Delivery['state'] | undefined, state));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <Button variant="primary" onClick={() => setPlanning(true)}>
          {t('new')}
        </Button>
      </div>
      <p className="text-muted">{t('help')}</p>
      <Field label={t('state')} filter>
        <Select
          bare
          value={state}
          onChange={setState}
          options={[
            { value: '', label: t('all') },
            ...states.map((s) => ({ value: s, label: t(`states.${s}`) })),
          ]}
        />
      </Field>
      <QueryView query={query} empty={t('empty')}>
        {(page) => (
          <div className="grid gap-6">
            {byDay(page.items, (iso) => formatDate(iso, locale)).map((g) => (
              <Section key={g.day} title={g.day}>
                <ul className="grid gap-2">
                  {g.items.map((d) => (
                    <li key={d.id} className="grid gap-2 rounded-md border border-line bg-surface p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{t(`methods.${d.method}`)}</span>
                        <StatusBadge entity="delivery" state={d.state} />
                      </div>
                      <p className="text-sm text-muted">
                        {d.location} · {d.recipient} · {formatDateTime(d.planned, locale)}
                      </p>
                      {d.state === 'failed' && (
                        <p role="note" className="text-sm">
                          {t('failedNote')}
                        </p>
                      )}
                      {d.state === 'failed' && d.reason && (
                        <p className="text-sm text-muted">
                          {t('why')}: {d.reason}
                        </p>
                      )}
                      {d.state === 'completed' && (
                        <p className="text-sm text-muted">
                          {t('completedNote')}
                          {d.return_event && (
                            <>
                              {' '}
                              <Named id={d.return_event} />
                            </>
                          )}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {outcomesOf(d.state).map((e, i) => (
                          <Button
                            key={e}
                            size="sm"
                            variant={e === 'fail' ? 'danger' : i === 0 ? 'primary' : 'secondary'}
                            onClick={() => setActing({ d, event: e })}
                          >
                            {t(`events.${e}`)}
                          </Button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </Section>
            ))}
          </div>
        )}
      </QueryView>
      {acting && <Act d={acting.d} event={acting.event} onClose={() => setActing(null)} />}
      {planning && <Plan onClose={() => setPlanning(false)} />}
    </div>
  );
}
