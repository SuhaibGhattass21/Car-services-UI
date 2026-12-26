'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import type { Locale } from '@/shared/i18n/config';
import { formatDate } from '@/shared/lib/time';
import { CarCell, Named } from '@/shared/names/named';
import { CustomerPicker, LookupPicker, MakeModelPicker } from '@/shared/pickers/pickers';
import { lookupQuery } from '@/shared/pickers/api';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Checkbox, DateTimeInput, DecimalInput, TextArea, TextInput } from '@/shared/ui/controls';
import { Plate, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Vehicle,
  customerQuery,
  technicalQuery,
  vehicleJobsQuery,
  vehicleOwnershipsQuery,
  vehicleQuery,
  vehiclesQuery,
  useRegisterVehicle,
  useTransfer,
  useWriteNotes,
} from '../api';
import {
  historyOf,
  mayReadOwners,
  mayRegisterVehicle,
  mayTransfer,
  mayWriteNotes,
  plateAsTyped,
} from '../rules';

function useLabel(family: string, parent?: string) {
  const locale = useLocale();
  const q = useQuery({ ...lookupQuery(family, parent), enabled: family === 'make' || !!parent });
  return (id?: string | null) => {
    const l = q.data?.items.find((x) => x.id === id);
    return l ? (locale === 'ar' ? l.label_ar : l.label_en) || l.label_en : id ? id.slice(0, 8) : '';
  };
}

function Register({ onClose }: { onClose: () => void }) {
  const t = useTranslations('customers.vehicles');
  const toast = useToast();
  const register = useRegisterVehicle();
  const [mm, setMm] = useState<{ make: string | null; model: string | null }>({ make: null, model: null });
  const [color, setColor] = useState<string | null>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const [v, setV] = useState({ plate: '', year: '', vin: '', mileage: '', declared: false });
  const duplicate = register.error instanceof ApiProblem && register.error.code === 'plate_exists';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('registerTitle')}
      facts={[]}
      confirm={t('register')}
      command={register}
      input={() => ({
        make: mm.make!,
        model: mm.model!,
        model_year: Number(v.year),
        plate: plateAsTyped(v.plate),
        declaration: v.declared,
        ...(color ? { color } : {}),
        ...(v.vin.trim() ? { vin: v.vin.trim() } : {}),
        ...(v.mileage ? { mileage: Number(v.mileage) } : {}),
        ...(owner ? { customer_id: owner } : {}),
      })}
      ready={!!mm.make && !!mm.model && Number(v.year) > 1950 && !!v.plate.trim()}
      onDone={() => toast(t('registered'))}
    >
      {duplicate && (
        <p role="note" className="rounded-md bg-waiting-bg p-3 text-sm text-waiting-fg">
          {t('duplicate')}
        </p>
      )}
      <MakeModelPicker value={mm} onChange={setMm} />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('plate')} required>
          <TextInput value={v.plate} onChange={(e) => setV({ ...v, plate: e.target.value })} />
        </Field>
        <Field label={t('year')} required>
          <DecimalInput value={v.year} onChange={(year) => setV({ ...v, year: year.replace(/\..*/, '') })} />
        </Field>
        <Field label={t('color')}>
          <LookupPicker family="color" value={color} onChange={setColor} />
        </Field>
        <Field label={t('mileage')}>
          <DecimalInput
            value={v.mileage}
            onChange={(mileage) => setV({ ...v, mileage: mileage.replace(/\..*/, '') })}
          />
        </Field>
      </div>
      <Field label={t('vin')}>
        <TextInput dir="ltr" value={v.vin} onChange={(e) => setV({ ...v, vin: e.target.value })} />
      </Field>
      <Field label={t('owner')} hint={t('ownerHelp')}>
        <CustomerPicker value={owner} onChange={setOwner} />
      </Field>
      <Checkbox
        label={t('declaration')}
        checked={v.declared}
        onChange={(declared) => setV({ ...v, declared })}
      />
    </Decision>
  );
}

export function VehiclesPage() {
  const t = useTranslations('customers.vehicles');
  const roles = useSession().roles;
  const state = useQueueState([]);
  const [mm, setMm] = useState<{ make: string | null; model: string | null }>({ make: null, model: null });
  const [color, setColor] = useState<string | null>(null);
  const query = useQuery(
    vehiclesQuery({
      ...(mm.make ? { make: mm.make } : {}),
      ...(mm.model ? { model: mm.model } : {}),
      ...(color ? { color } : {}),
    }),
  );
  const makeName = useLabel('make');
  const [adding, setAdding] = useState(false);
  const columns: Column<Vehicle>[] = [
    { id: 'plate', header: t('plate'), cell: (v) => <CarCell id={v.id} plate={v.plate} /> },
    { id: 'make', header: t('make'), cell: (v) => makeName(v.make) },
    { id: 'year', header: t('year'), cell: (v) => v.model_year, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayRegisterVehicle(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('register')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <Section title={t('filters')}>
        <MakeModelPicker value={mm} onChange={setMm} />
        <Field label={t('color')}>
          <LookupPicker family="color" value={color} onChange={setColor} />
        </Field>
      </Section>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(v) => `/vehicles/${v.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Register onClose={() => setAdding(false)} />}
    </div>
  );
}

function OwnerName({ id }: { id: string }) {
  const c = useQuery({ ...customerQuery(id), retry: false });
  return <span className="font-semibold">{c.data?.full_name ?? <Named id={id} />}</span>;
}

function Technical({ v, roles }: { v: Vehicle; roles: string[] }) {
  const t = useTranslations('customers.vehicles');
  const toast = useToast();
  const [load, setLoad] = useState(false);
  const technical = useQuery({ ...technicalQuery(v.id), enabled: load });
  const write = useWriteNotes(v);
  const [notes, setNotes] = useState<string | null>(null);
  const text = notes ?? technical.data?.notes ?? '';
  return (
    <Section title={t('technical')}>
      <p className="text-sm text-muted">{t('technicalHelp')}</p>
      {!load ? (
        <div>
          <Button onClick={() => setLoad(true)}>{t('loadTechnical')}</Button>
        </div>
      ) : (
        <QueryView query={technical} empty={t('noNotes')}>
          {(d) => (
            <div className="grid gap-3">
              <Facts
                items={[
                  { label: t('vin'), value: d.vin ? <Ref>{d.vin}</Ref> : '—' },
                  { label: t('mileage'), value: d.mileage ?? '—' },
                ]}
              />
              <Field label={t('notes')}>
                <TextArea
                  value={text}
                  readOnly={!mayWriteNotes(roles)}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
              {mayWriteNotes(roles) && (
                <div>
                  <Button
                    variant="primary"
                    busy={write.isPending}
                    onClick={() => write.mutate({ notes: text }, { onSuccess: () => toast(t('notesSaved')) })}
                  >
                    {t('saveNotes')}
                  </Button>
                </div>
              )}
            </div>
          )}
        </QueryView>
      )}
    </Section>
  );
}

function Transfer({
  v,
  jobs,
  onClose,
}: {
  v: Vehicle;
  jobs: { id: string; ref: string }[];
  onClose: () => void;
}) {
  const t = useTranslations('customers.vehicles');
  const toast = useToast();
  const transfer = useTransfer(v);
  const [owner, setOwner] = useState<string | null>(null);
  const [consent, setConsent] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState<string | null>(null);
  const [shared, setShared] = useState<string[]>([]);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('transferTitle')}
      facts={[
        { label: t('plate'), value: <Plate>{v.plate}</Plate> },
        { label: 'v', value: v.version },
      ]}
      confirm={t('transfer')}
      danger
      command={transfer}
      input={() => ({ new_customer: owner!, consent: consent[0]!, shared_jobs: shared, effective_at: at! })}
      ready={!!owner && consent.length > 0 && !!at && !busy}
      onDone={() => toast(t('transferred'))}
    >
      <p className="text-sm text-muted">{t('transferHelp')}</p>
      <Field label={t('newOwner')} required>
        <CustomerPicker value={owner} onChange={setOwner} />
      </Field>
      <div className="grid gap-1">
        <span className="text-sm font-semibold">{t('consent')}</span>
        <EvidencePicker
          label={t('consent')}
          purpose="ownership_consent"
          target={v.id}
          value={consent}
          onChange={setConsent}
          onBusyChange={setBusy}
        />
      </div>
      <Field label={t('effective')} required>
        <DateTimeInput value={at} onChange={setAt} />
      </Field>
      <fieldset className="grid gap-1">
        <legend className="text-sm font-semibold">{t('sharedJobs')}</legend>
        <p className="text-sm text-muted">{t('sharedHelp')}</p>
        {jobs.map((j) => (
          <Checkbox
            key={j.id}
            label={j.ref}
            checked={shared.includes(j.id)}
            onChange={(on) => setShared(on ? [...shared, j.id] : shared.filter((x) => x !== j.id))}
          />
        ))}
      </fieldset>
    </Decision>
  );
}

export function VehiclePage({ id }: { id: string }) {
  const t = useTranslations('customers.vehicles');
  const vehicle = useQuery(vehicleQuery(id));
  return (
    <QueryView query={vehicle} empty={t('empty')}>
      {(v) => <VehicleView v={v} />}
    </QueryView>
  );
}

function VehicleView({ v }: { v: Vehicle }) {
  const t = useTranslations('customers.vehicles');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const owners = useQuery({ ...vehicleOwnershipsQuery(v.id), enabled: mayReadOwners(roles) });
  const jobs = useQuery(vehicleJobsQuery(v.id));
  const make = useLabel('make');
  const [asking, setAsking] = useState(false);
  const model = useLabel('model', v.make);
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={v.plate}
        subject={v.id}
        plate={v.plate}
        at={v.updated_at}
        actions={
          mayTransfer(roles)
            ? [{ id: 'transfer', label: t('transfer'), onSelect: () => setAsking(true), danger: true }]
            : []
        }
      />
      <Section title={t('title')}>
        <Facts
          items={[
            { label: t('make'), value: make(v.make) },
            { label: t('model'), value: model(v.model) },
            { label: t('year'), value: v.model_year },
            { label: t('plate'), value: <Plate>{v.plate}</Plate> },
          ]}
        />
      </Section>
      {mayReadOwners(roles) && (
        <Section title={t('ownership')}>
          <QueryView query={owners} empty={t('noOwnership')}>
            {(page) => (
              <ol className="grid gap-2">
                {historyOf(page.items).map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                  >
                    <span className="grid">
                      <OwnerName id={o.customer} />
                      <span className="text-sm text-muted">
                        {t('from')} {formatDate(o.starts, locale)}
                        {o.ends ? ` · ${t('until', { date: formatDate(o.ends, locale) })}` : ''}
                      </span>
                    </span>
                    {!o.ends && <ToneBadge tone="success">{t('present')}</ToneBadge>}
                  </li>
                ))}
              </ol>
            )}
          </QueryView>
        </Section>
      )}
      <Section title={t('jobs')}>
        <QueryView query={jobs} empty={t('noJobs')}>
          {(page) => (
            <ul className="grid gap-2">
              {page.items.map((j) => (
                <li
                  key={j.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                >
                  <Link href={`/jobs/${j.id}` as Route} className="font-semibold">
                    <Ref>{j.ref}</Ref>
                  </Link>
                  <span className="flex items-center gap-3">
                    {j.owner && (
                      <span className="text-sm text-muted">
                        {t('jobOwner')}: <OwnerName id={j.owner} />
                      </span>
                    )}
                    <StatusBadge entity="job" state={j.state} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Section>
      {roles.includes('Technical') && <Technical v={v} roles={roles} />}
      {asking && (
        <Transfer
          v={v}
          jobs={(jobs.data?.items ?? []).map((j) => ({ id: j.id, ref: j.ref }))}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  );
}
