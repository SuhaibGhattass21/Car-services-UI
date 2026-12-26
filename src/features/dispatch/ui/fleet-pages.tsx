'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { formatInt } from '@/shared/lib/money';
import type { Locale } from '@/shared/i18n/config';
import { useState } from 'react';
import { Named, Pictured } from '@/shared/names/named';
import { StaffPicker } from '@/shared/pickers/pickers';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { Checkbox, DateTimeInput, DecimalInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { Timeline } from '@/shared/ui/timeline';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type FleetEvent,
  type FleetUnit,
  eventsQuery,
  unitQuery,
  unitsQuery,
  useCreateUnit,
  useRecordEvent,
} from '../api';
import { type Due, lastOdometer, needsOdometerConfirmation, nextDue, sortByDue } from '../rules';

const eventKinds = ['fuel', 'maintenance', 'breakdown', 'registration', 'insurance'] as const;
const tone = {
  available: 'success',
  busy: 'waiting',
  returning: 'progress',
  maintenance: 'neutral',
} as const;

function DueCell({ due }: { due: Due | null }) {
  const t = useTranslations('fleet');
  return due ? (
    <span className="flex flex-wrap items-center gap-2">
      {t(`dueKinds.${due.kind}`)} <Age at={due.at} />
    </span>
  ) : (
    <span className="text-muted">{t('noDue')}</span>
  );
}

function AddUnit() {
  const t = useTranslations('fleet');
  const toast = useToast();
  const create = useCreateUnit();
  const [v, setV] = useState({ plate: '', kind: '', capacity: '', odometer: '' });
  const [driver, setDriver] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const bad = (x: string) => (tried && !x.trim() ? { message: 'required' } : undefined);
  return (
    <Adding label={t('add')}>
      {(close) => (
        <div className="grid gap-4">
          <form
            noValidate
            className="grid gap-3 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
              if (!v.plate.trim() || !v.kind.trim() || !v.capacity.trim() || v.odometer === '') return;
              create.mutate(
                {
                  plate: v.plate.trim(),
                  kind: v.kind.trim(),
                  capacity: v.capacity.trim(),
                  odometer: Number(v.odometer),
                  ...(driver ? { driver } : {}),
                },
                {
                  onSuccess: () => {
                    close();
                    toast(t('added'));
                    setV({ plate: '', kind: '', capacity: '', odometer: '' });
                    setDriver(null);
                    setTried(false);
                  },
                },
              );
            }}
          >
            <Field label={t('plate')} required error={bad(v.plate)}>
              <TextInput value={v.plate} onChange={(e) => setV({ ...v, plate: e.target.value })} />
            </Field>
            <Field label={t('kind')} required error={bad(v.kind)}>
              <TextInput value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })} />
            </Field>
            <Field label={t('capacity')} required error={bad(v.capacity)}>
              <TextInput value={v.capacity} onChange={(e) => setV({ ...v, capacity: e.target.value })} />
            </Field>
            <Field label={t('odometer')} required error={bad(v.odometer)}>
              <DecimalInput value={v.odometer} onChange={(odometer) => setV({ ...v, odometer })} />
            </Field>
            <Field label={t('driver')}>
              <StaffPicker value={driver} onChange={setDriver} />
            </Field>
            <div className="md:col-span-2">
              <Button type="submit" variant="primary" busy={create.isPending}>
                {t('add')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </Adding>
  );
}

const useFmt = () => {
  const locale = useLocale() as Locale;
  return (n: number) => formatInt(n, locale);
};

export function FleetPage() {
  const t = useTranslations('fleet');
  const fmt = useFmt();
  const state = useQueueState([]);
  const units = useQuery(unitsQuery());
  const events = useQuery(eventsQuery());
  const rows = units.data
    ? {
        ...units,
        data: {
          ...units.data,
          items: sortByDue(
            units.data.items.map((u) => ({
              ...u,
              due: nextDue((events.data?.items ?? []).filter((e) => e.unit === u.id)),
            })),
          ),
        },
      }
    : units;
  type Row = FleetUnit & { due: Due | null };
  const columns: Column<Row>[] = [
    { id: 'plate', header: t('plate'), cell: (u) => <Pictured id={u.id}>{u.plate}</Pictured> },
    { id: 'due', header: t('due'), cell: (u) => <DueCell due={u.due} /> },
    {
      id: 'status',
      header: t('status'),
      cell: (u) => <ToneBadge tone={tone[u.status]}>{t(`statuses.${u.status}`)}</ToneBadge>,
    },
    { id: 'kind', header: t('kind'), cell: (u) => u.kind, priority: 'low' },
    {
      id: 'odometer',
      header: t('odometer'),
      cell: (u) => <span className="ltr-data">{fmt(u.odometer)}</span>,
      priority: 'low',
    },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <AddUnit />
      </div>
      <Queue
        query={rows as never}
        state={state}
        columns={columns}
        rowHref={(u) => `/dispatch/fleet/${u.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}

function RecordEvent({ unit, events }: { unit: FleetUnit; events: FleetEvent[] }) {
  const t = useTranslations('fleet');
  const fmt = useFmt();
  const toast = useToast();
  const record = useRecordEvent();
  const [kind, setKind] = useState<FleetEvent['kind']>('fuel');
  const [occurred, setOccurred] = useState<string | null>(null);
  const [meter, setMeter] = useState('');
  const [liters, setLiters] = useState('');
  const [due, setDue] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [tried, setTried] = useState(false);
  const last = lastOdometer(unit, events);
  const lower = needsOdometerConfirmation(meter === '' ? null : Number(meter), last);
  const ok = !!occurred && (!lower || confirmed);
  return (
    <Section title={t('event')}>
      <form
        noValidate
        className="grid gap-3 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!ok) return;
          record.mutate(
            {
              unit: unit.id,
              kind,
              occurred: occurred!,
              ...(meter !== '' ? { meter: Number(meter) } : {}),
              ...(liters ? { liters: Number(liters) } : {}),
              ...(due ? { next_due: due } : {}),
              ...(notes.trim() ? { notes: notes.trim() } : {}),
            },
            {
              onSuccess: () => {
                toast(t('saved'));
                setMeter('');
                setLiters('');
                setDue(null);
                setNotes('');
                setConfirmed(false);
                setTried(false);
              },
            },
          );
        }}
      >
        <Field label={t('eventKind')} required>
          <Select
            bare
            value={kind}
            onChange={(k) => setKind(k as FleetEvent['kind'])}
            options={eventKinds.map((k) => ({ value: k, label: t(`dueKinds.${k}`) }))}
          />
        </Field>
        <Field
          label={t('occurred')}
          required
          error={tried && !occurred ? { message: 'required' } : undefined}
        >
          <DateTimeInput value={occurred} onChange={setOccurred} />
        </Field>
        <Field label={t('meter')}>
          <DecimalInput
            value={meter}
            onChange={(m) => {
              setMeter(m);
              setConfirmed(false);
            }}
          />
        </Field>
        {kind === 'fuel' && (
          <Field label={t('liters')}>
            <DecimalInput value={liters} onChange={setLiters} />
          </Field>
        )}
        <Field label={t('nextDue')}>
          <DateTimeInput value={due} onChange={setDue} />
        </Field>
        <div className="md:col-span-2">
          <Field label={t('notes')}>
            <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
        {lower && (
          <div role="alert" className="grid gap-2 rounded-md bg-waiting-bg p-3 text-waiting-fg md:col-span-2">
            <p>{t('lower', { last: fmt(last) })}</p>
            <Checkbox label={t('confirmLower')} checked={confirmed} onChange={setConfirmed} />
          </div>
        )}
        <div className="md:col-span-2">
          <Button type="submit" variant="primary" busy={record.isPending} disabled={lower && !confirmed}>
            {t('save')}
          </Button>
        </div>
      </form>
    </Section>
  );
}

export function FleetUnitPage({ id }: { id: string }) {
  const t = useTranslations('fleet');
  const fmt = useFmt();
  const unit = useQuery(unitQuery(id));
  const events = useQuery(eventsQuery(id));
  return (
    <QueryView query={unit} empty={t('empty')}>
      {(u) => {
        const list = events.data?.items ?? [];
        const due = nextDue(list);
        return (
          <div className="grid gap-6">
            <RecordHeader
              heading="h1"
              reference={u.plate}
              subject={u.id}
              status={<ToneBadge tone={tone[u.status]}>{t(`statuses.${u.status}`)}</ToneBadge>}
              at={u.updated_at}
            />
            <Section title={t('title')}>
              <Facts
                items={[
                  { label: t('kind'), value: u.kind },
                  { label: t('capacity'), value: u.capacity },
                  {
                    label: t('odometer'),
                    value: <span className="ltr-data">{fmt(lastOdometer(u, list))}</span>,
                  },
                  { label: t('due'), value: <DueCell due={due} /> },
                  ...(u.driver ? [{ label: t('driver'), value: <Named id={u.driver} /> }] : []),
                  ...(u.team ? [{ label: t('team'), value: <Named id={u.team} /> }] : []),
                ]}
              />
            </Section>
            <Section title={t('history')}>
              {list.length === 0 ? (
                <p className="text-muted">{t('noHistory')}</p>
              ) : (
                <Timeline
                  entries={list.map((e) => ({
                    id: e.id,
                    at: e.occurred,
                    actor: t(`dueKinds.${e.kind}`),
                    text:
                      [e.notes, e.meter !== undefined && t('meterAt', { km: fmt(e.meter) })]
                        .filter(Boolean)
                        .join(' · ') || t(`dueKinds.${e.kind}`),
                  }))}
                />
              )}
            </Section>
            <RecordEvent unit={u} events={list} />
          </div>
        );
      }}
    </QueryView>
  );
}
