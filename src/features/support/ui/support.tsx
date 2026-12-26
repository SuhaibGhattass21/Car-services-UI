'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { useWord } from '@/shared/i18n/word';
import { formatDate } from '@/shared/lib/time';
import { Named } from '@/shared/names/named';
import { CustomerPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select, TextArea } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type SupportCase,
  candidateJobsQuery,
  caseQuery,
  casesQuery,
  jobQuery,
  useAssess,
  useCloseCase,
  useOpenCase,
  useResolve,
} from '../api';
import { kinds, mayAssess, mayClose, mayOpen, mayResolve, queueOrder } from '../rules';

const states = ['open', 'review', 'resolved', 'closed'] as const;

function Open({ onClose, job }: { onClose: () => void; job?: string }) {
  const t = useTranslations('support');
  const toast = useToast();
  const open = useOpenCase();
  const [v, setV] = useState({
    kind: 'complaint' as SupportCase['kind'],
    summary: '',
    job: job ?? '',
    vehicle: '',
  });
  const [customer, setCustomer] = useState<string | null>(null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('openTitle')}
      facts={[]}
      confirm={t('open')}
      command={open}
      input={() => ({
        kind: v.kind,
        summary: v.summary.trim(),
        ...(customer ? { customer } : {}),
        ...(v.job.trim() ? { job: v.job.trim() } : {}),
        ...(v.vehicle.trim() ? { vehicle: v.vehicle.trim() } : {}),
      })}
      ready={!!v.summary.trim()}
      onDone={() => toast(t('opened_done'))}
    >
      <Field label={t('kind')} required>
        <Select
          bare
          value={v.kind}
          onChange={(k) => setV({ ...v, kind: k as SupportCase['kind'] })}
          options={kinds.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
        />
      </Field>
      {v.kind === 'callback' && (
        <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
          {t('callbackNote')}
        </p>
      )}
      {v.kind === 'incident' && (
        <p role="note" className="text-sm text-muted">
          {t('incidentNote')}
        </p>
      )}
      <Field label={t('customer')}>
        <CustomerPicker value={customer} onChange={setCustomer} />
      </Field>
      <Field label={t('job')}>
        <RecordPicker kind="job" value={v.job} onChange={(job) => setV({ ...v, job })} />
      </Field>
      <Field label={t('vehicle')}>
        <RecordPicker kind="vehicle" value={v.vehicle} onChange={(vehicle) => setV({ ...v, vehicle })} />
      </Field>
      <Field label={t('summary')} required>
        <TextArea value={v.summary} onChange={(e) => setV({ ...v, summary: e.target.value })} />
      </Field>
    </Decision>
  );
}

export function SupportPage() {
  const t = useTranslations('support');
  const roles = useSession().roles;
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((s) => ({ value: s, label: t(`states.${s}`) })) },
  ]);
  const query = useQuery(casesQuery(state.filters.state as SupportCase['state'] | undefined, state.key));
  const fromRating = useSearchParams().get('job') ?? undefined;
  const [adding, setAdding] = useState(!!fromRating);
  const ordered = query.data
    ? { ...query, data: { ...query.data, items: queueOrder(query.data.items) } }
    : query;
  const columns: Column<SupportCase>[] = [
    { id: 'ref', header: t('ref'), cell: (c) => <Ref>{c.ref}</Ref> },
    {
      id: 'kind',
      header: t('kind'),
      cell: (c) => (
        <ToneBadge tone={c.kind === 'callback' ? 'progress' : 'neutral'}>{t(`kinds.${c.kind}`)}</ToneBadge>
      ),
    },
    { id: 'state', header: t('state'), cell: (c) => <StatusBadge entity="support_case" state={c.state} /> },
    { id: 'summary', header: t('summary'), cell: (c) => c.summary, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayOpen(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('open')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <Queue
        query={ordered as never}
        state={state}
        columns={columns}
        rowHref={(c) => `/support/${c.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Open job={fromRating} onClose={() => setAdding(false)} />}
    </div>
  );
}

function Original({ c }: { c: SupportCase }) {
  const t = useTranslations('support');
  const locale = useLocale() as Locale;
  const job = useQuery({ ...jobQuery(c.job ?? ''), enabled: !!c.job });
  return (
    <Section title={t('original')}>
      {!c.job ? (
        <p className="text-muted">{t('noOriginal')}</p>
      ) : (
        <QueryView query={job} empty={t('noOriginal')}>
          {(j) => (
            <div className="grid gap-2">
              <Facts
                items={[
                  {
                    label: t('originalJob'),
                    value: (
                      <Link className="underline" href={`/jobs/${j.id}` as Route}>
                        <Ref>{j.ref}</Ref>
                      </Link>
                    ),
                  },
                  { label: t('state'), value: <StatusBadge entity="job" state={j.state} /> },
                ]}
              />
              {c.kind === 'callback' && j.closed_at && (
                <p className="text-sm">{t('callbackWindow', { date: formatDate(j.closed_at, locale) })}</p>
              )}
            </div>
          )}
        </QueryView>
      )}
      {c.kind === 'callback' && (
        <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
          {t('callbackNote')}
        </p>
      )}
    </Section>
  );
}

function Assess({ c, onClose }: { c: SupportCase; onClose: () => void }) {
  const t = useTranslations('support');
  const toast = useToast();
  const assess = useAssess(c);
  const jobs = useQuery(
    candidateJobsQuery(c.vehicle ? { vehicle: c.vehicle } : c.customer ? { owner: c.customer } : {}),
  );
  const [job, setJob] = useState(c.job ?? '');
  const [recurring, setRecurring] = useState(false);
  const [notes, setNotes] = useState('');
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('assessTitle')}
      facts={[
        { label: t('ref'), value: <Ref>{c.ref}</Ref> },
        { label: 'v', value: c.version },
      ]}
      confirm={t('assess')}
      command={assess}
      input={() => ({ original_job: job, recurring, notes: notes.trim() })}
      ready={!!job && !!notes.trim()}
      onDone={() => toast(t('assessed'))}
    >
      <p className="text-sm text-muted">{t('assessHelp')}</p>
      <Field label={t('originalJob')} required>
        <Select
          bare
          value={job}
          onChange={setJob}
          placeholder={t('pick')}
          options={(jobs.data?.items ?? []).map((j) => ({ value: j.id, label: j.ref }))}
        />
      </Field>
      <Checkbox label={t('recurring')} checked={recurring} onChange={setRecurring} />
      <Field label={t('notes')} required>
        <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </Decision>
  );
}

export function CasePage({ id }: { id: string }) {
  const t = useTranslations('support');
  const toast = useToast();
  const roles = useSession().roles;
  const query = useQuery(caseQuery(id));
  const [acting, setActing] = useState<'assess' | 'resolve' | 'close' | null>(null);
  return (
    <QueryView query={query} empty={t('empty')}>
      {(c) => <CaseView c={c} roles={roles} acting={acting} setActing={setActing} toast={toast} />}
    </QueryView>
  );
}

function CaseView({
  c,
  roles,
  acting,
  setActing,
  toast,
}: {
  c: SupportCase;
  roles: string[];
  acting: 'assess' | 'resolve' | 'close' | null;
  setActing: (a: 'assess' | 'resolve' | 'close' | null) => void;
  toast: (m: string) => void;
}) {
  const t = useTranslations('support');
  const resolve = useResolve(c);
  const close = useCloseCase(c);
  const primary =
    c.state === 'open' && mayAssess(roles, c.state)
      ? 'assess'
      : mayResolve(roles, c.state)
        ? 'resolve'
        : mayClose(roles, c)
          ? 'close'
          : null;
  const done = () => setActing(null);
  const plainWord = useWord();
  const word = (code: string) =>
    (['dependency', 'not_resolved', 'no_communication'] as const).includes(code as 'dependency')
      ? t(`blockers.${code as 'dependency'}`)
      : plainWord(code);
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={c.ref}
        subject={c.job ?? c.vehicle ?? undefined}
        status={
          <>
            <StatusBadge entity="support_case" state={c.state} />
            <ToneBadge tone="neutral">{t(`kinds.${c.kind}`)}</ToneBadge>
          </>
        }
        at={c.opened}
        primary={
          primary ? (
            <Button variant="primary" onClick={() => setActing(primary)}>
              {t(primary)}
            </Button>
          ) : undefined
        }
        actions={
          c.state === 'review' && mayAssess(roles, c.state)
            ? [{ id: 'assess', label: t('assess'), onSelect: () => setActing('assess') }]
            : []
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('summary')}>
          <p>{c.summary}</p>
          <Facts
            items={[
              { label: t('priority'), value: c.priority ? t('priority') : '—' },
              ...(c.owner ? [{ label: t('owner'), value: <Named id={c.owner} /> }] : []),
              ...(c.resolution ? [{ label: t('resolution'), value: c.resolution }] : []),
            ]}
          />
          {c.state === 'resolved' && !c.resolution && (
            <p className="text-sm text-muted">{t('needResolution')}</p>
          )}
        </Section>
        <Original c={c} />
      </div>
      {acting === 'assess' && <Assess c={c} onClose={done} />}
      {acting === 'resolve' && (
        <Decision
          open
          onOpenChange={(o) => !o && done()}
          title={t('resolveTitle')}
          facts={[
            { label: t('ref'), value: <Ref>{c.ref}</Ref> },
            { label: 'v', value: c.version },
          ]}
          confirm={t('resolve')}
          reason={{ label: t('resolution'), required: true }}
          command={resolve}
          input={(resolution) => ({ resolution })}
          blocker={({ code, department }) => `${word(code)}${department ? ` · ${department}` : ''}`}
          onDone={() => toast(t('resolved'))}
        />
      )}
      {acting === 'close' && (
        <Decision
          open
          onOpenChange={(o) => !o && done()}
          title={t('closeTitle')}
          facts={[
            { label: t('ref'), value: <Ref>{c.ref}</Ref> },
            { label: t('resolution'), value: c.resolution ?? '—' },
            { label: 'v', value: c.version },
          ]}
          confirm={t('close')}
          reason={{ label: t('outcome'), required: true }}
          command={close}
          input={(outcome) => ({ outcome })}
          blocker={({ code, department }) => `${word(code)}${department ? ` · ${department}` : ''}`}
          onDone={() => toast(t('closed'))}
        >
          <p className="text-sm text-muted">{t('closeHelp')}</p>
        </Decision>
      )}
    </div>
  );
}
