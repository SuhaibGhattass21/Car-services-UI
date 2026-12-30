'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { LiveDot } from '@/shared/brand/live-dot';
import { Word } from '@/shared/i18n/word';
import { Named, useNames } from '@/shared/names/named';
import { usePlates, VehicleCell } from '@/shared/pickers/vehicle-cell';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextInput } from '@/shared/ui/controls';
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
  type Custody,
  type Job,
  type Leg,
  type LegEvent,
  custodiesQuery,
  custodyQuery,
  jobQuery,
  legsQuery,
  linkedJobsQuery,
  locationQuery,
  useLegEvent,
  useOpenCustody,
  usePlanLeg,
} from '../api';
import { legEvents, legOrder, mayChange, underWay } from '../rules';

// Packets are read further down the page: their forms and the evidence picker load when this page does not need them first.
const HandoverList = dynamic(() => import('./handover').then((m) => m.HandoverList));

const states = ['pending', 'held', 'returned'] as const;

export function CustodyListPage() {
  const t = useTranslations('custody');
  const plates = usePlates();
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((s) => ({ value: s, label: t(`states.${s}`) })) },
  ]);
  const query = useQuery(custodiesQuery(state.filters.state as Custody['state'] | undefined, state.key));
  const columns: Column<Custody>[] = [
    { id: 'vehicle', header: t('vehicle'), cell: (c) => <VehicleCell id={c.vehicle} plates={plates} /> },
    { id: 'state', header: t('state'), cell: (c) => <StatusBadge entity="custody" state={c.state} /> },
    { id: 'opened', header: t('opened'), cell: (c) => <Age at={c.opened} />, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(c) => `/custody/${c.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}

function Event({ leg, event, onClose }: { leg: Leg; event: LegEvent; onClose: () => void }) {
  const t = useTranslations('custody');
  const toast = useToast();
  const move = useLegEvent(leg);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(`eventTitle.${event}`)}
      facts={[
        { label: t('kind'), value: t(`kinds.${leg.kind}`) },
        { label: t('origin'), value: leg.origin },
        { label: t('destination'), value: leg.destination },
        { label: 'v', value: leg.version },
      ]}
      confirm={t(`events.${event}`)}
      danger={event === 'cancel'}
      reason={event === 'cancel' ? { label: t('reason'), required: true } : undefined}
      command={move}
      input={(reason) => (event === 'cancel' ? { event, reason } : { event })}
      blocker={({ code }) => (code === 'not_authorized' ? t('needsAuthorization') : <Word code={code} />)}
      onDone={() => toast(t('eventDone'))}
    />
  );
}

function Movements({ custody, jobs, roles }: { custody: Custody; jobs: Job[]; roles: string[] }) {
  const t = useTranslations('custody');
  const legs = useQuery(legsQuery(custody.id));
  const [acting, setActing] = useState<{ leg: Leg; event: LegEvent } | null>(null);
  const [planning, setPlanning] = useState(false);
  const may = mayChange(roles);
  return (
    <Section
      title={t('moves')}
      action={may ? <Button onClick={() => setPlanning(true)}>{t('plan')}</Button> : undefined}
    >
      <QueryView query={legs} empty={t('noMoves')}>
        {(page) => {
          const ordered = legOrder(page.items);
          const going = underWay(ordered);
          return (
            <ol className="grid gap-2" aria-label={t('moves')}>
              {ordered.map((l) => (
                <li key={l.id} className="grid gap-2 rounded-md border border-line bg-surface p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {t(`kinds.${l.kind}`)} · {t(`modes.${l.mode}`)}
                    </span>
                    <span className="flex items-center gap-3">
                      {going?.id === l.id && <LiveDot status="live" label={t('fresh.live')} />}
                      <StatusBadge entity="leg" state={l.state} />
                    </span>
                  </div>
                  <p className="text-sm text-muted">
                    {l.origin} {'→'} {l.destination} · <Age at={l.planned} />
                  </p>
                  {l.offer && (
                    <p className="text-sm">
                      {t('charged')}: <Named id={l.offer} />
                    </p>
                  )}
                  {may && (
                    <div className="flex flex-wrap gap-2">
                      {legEvents(l.state).map((e, i) => (
                        <Button
                          key={e}
                          size="sm"
                          variant={e === 'cancel' ? 'danger' : i === 0 ? 'primary' : 'secondary'}
                          onClick={() => setActing({ leg: l, event: e })}
                        >
                          {t(`events.${e}`)}
                        </Button>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          );
        }}
      </QueryView>
      {acting && <Event leg={acting.leg} event={acting.event} onClose={() => setActing(null)} />}
      {planning && <Plan custody={custody} jobs={jobs} onClose={() => setPlanning(false)} />}
    </Section>
  );
}

function Plan({ custody, jobs, onClose }: { custody: Custody; jobs: Job[]; onClose: () => void }) {
  const t = useTranslations('custody');
  const toast = useToast();
  const plan = usePlanLeg();
  const [v, setV] = useState({
    job: jobs[0]?.id ?? '',
    kind: 'pickup' as Leg['kind'],
    mode: 'tow' as Leg['mode'],
    origin: '',
    destination: '',
  });
  const [planned, setPlanned] = useState<string | null>(null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('planTitle')}
      facts={[{ label: t('vehicle'), value: <Named id={custody.vehicle} /> }]}
      confirm={t('plan')}
      command={plan}
      input={() => ({
        job: v.job,
        custody: custody.id,
        kind: v.kind,
        mode: v.mode,
        origin: v.origin.trim(),
        destination: v.destination.trim(),
        planned: planned!,
      })}
      ready={!!v.job && !!v.origin.trim() && !!v.destination.trim() && !!planned}
      onDone={() => toast(t('planned_done'))}
    >
      <Field label={t('job')} required>
        <Select
          bare
          value={v.job}
          onChange={(job) => setV({ ...v, job })}
          options={jobs.map((j) => ({ value: j.id, label: j.ref }))}
        />
      </Field>
      <Field label={t('kind')} required>
        <Select
          bare
          value={v.kind}
          onChange={(kind) => setV({ ...v, kind: kind as Leg['kind'] })}
          options={(['pickup', 'transfer', 'delivery'] as const).map((k) => ({
            value: k,
            label: t(`kinds.${k}`),
          }))}
        />
      </Field>
      <Field label={t('mode')} required>
        <Select
          bare
          value={v.mode}
          onChange={(mode) => setV({ ...v, mode: mode as Leg['mode'] })}
          options={(['drive', 'tow', 'transporter'] as const).map((k) => ({
            value: k,
            label: t(`modes.${k}`),
          }))}
        />
      </Field>
      <Field label={t('origin')} required>
        <TextInput value={v.origin} onChange={(e) => setV({ ...v, origin: e.target.value })} />
      </Field>
      <Field label={t('destination')} required>
        <TextInput value={v.destination} onChange={(e) => setV({ ...v, destination: e.target.value })} />
      </Field>
      <Field label={t('planned')} required>
        <DateTimeInput value={planned} onChange={setPlanned} />
      </Field>
    </Decision>
  );
}

/** Two separate facts: who verifiably has the car (the chain's state) and where it was last measured (a reading). */
function Holder({ custody, jobs }: { custody: Custody; jobs: Job[] }) {
  const t = useTranslations('custody');
  const first = jobs[0]?.id ?? '';
  const where = useQuery({ ...locationQuery(first), enabled: !!first });
  const r = where.data;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Section title={t('holder')}>
        <p className="text-sm text-muted">{t('holderHelp')}</p>
        <p className="font-semibold">{t(`states.${custody.state}`)}</p>
        <p className="text-sm text-muted">
          {t('holderSince', { time: '' }).trim()} <Age at={custody.opened} />
        </p>
      </Section>
      <Section title={t('measured')}>
        <p className="text-sm text-muted">{t('measuredHelp')}</p>
        {r ? (
          <div className="grid gap-1">
            <LiveDot status={r.status} label={t(`fresh.${r.status}`)} />
            {r.captured && (
              <p className="text-sm text-muted">
                {t('seen', { time: '' }).trim()} <Age at={r.captured} />
              </p>
            )}
          </div>
        ) : (
          <p className="text-muted">{t('noReading')}</p>
        )}
      </Section>
    </div>
  );
}

export function CustodyPage({ id }: { id: string }) {
  const t = useTranslations('custody');
  const roles = useSession().roles;
  const custody = useQuery(custodyQuery(id));
  const jobs = useQuery(linkedJobsQuery(id));
  const plates = usePlates();
  const nameOf = useNames([custody.data?.vehicle]);
  return (
    <QueryView query={custody} empty={t('empty')}>
      {(c) => (
        <div className="grid gap-6">
          <RecordHeader
            reference={nameOf(c.vehicle)}
            subject={c.vehicle}
            status={<StatusBadge entity="custody" state={c.state} />}
            plate={plates.get(c.vehicle)}
            at={c.opened}
          />
          <Holder custody={c} jobs={jobs.data?.items ?? []} />
          <Section title={t('jobs')}>
            <QueryView query={jobs} empty={t('noJobs')}>
              {(page) => (
                <ul className="grid gap-2">
                  {page.items.map((j) => (
                    <li
                      key={j.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                    >
                      <Ref>{j.ref}</Ref>
                      <span className="flex items-center gap-3">
                        <StatusBadge entity="job" state={j.state} />
                        <Link className="text-sm underline" href={`/jobs/${j.id}` as Route}>
                          {t('openJob')}
                        </Link>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Section>
          <HandoverList custody={c.id} />
          <Movements custody={c} jobs={jobs.data?.items ?? []} roles={roles} />
        </div>
      )}
    </QueryView>
  );
}

/** The job's own Custody tab: its chain, or the one command that starts or joins it. */
export function JobCustody({ job }: { job: string }) {
  const t = useTranslations('custody');
  const toast = useToast();
  const roles = useSession().roles;
  const record = useQuery(jobQuery(job));
  const jobVersion = useVersionOf(job, target.job);
  const open = useOpenCustody(job, jobVersion);
  const [asking, setAsking] = useState(false);
  return (
    <QueryView query={record} empty={t('noCustody')}>
      {(j) =>
        j.custody ? (
          <Section title={t('jobTab')}>
            <Facts
              items={[
                {
                  label: t('title'),
                  value: (
                    <Link className="underline" href={`/custody/${j.custody}` as Route}>
                      {t('openChain')}
                    </Link>
                  ),
                },
              ]}
            />
          </Section>
        ) : (
          <Section title={t('jobTab')}>
            <p className="text-muted">{t('noCustody')}</p>
            {mayChange(roles) && (
              <div>
                <Button variant="primary" onClick={() => setAsking(true)}>
                  {t('open')}
                </Button>
              </div>
            )}
            {asking && (
              <Decision
                open
                onOpenChange={setAsking}
                title={t('openTitle')}
                facts={[
                  { label: t('vehicle'), value: <Named id={j.vehicle} /> },
                  { label: 'v', value: j.version },
                ]}
                confirm={t('open')}
                command={open}
                input={() => ({ vehicle: j.vehicle })}
                onDone={() => toast(t('opened_done'))}
              >
                <p className="text-sm text-muted">{t('openHelp')}</p>
              </Decision>
            )}
          </Section>
        )
      }
    </QueryView>
  );
}
