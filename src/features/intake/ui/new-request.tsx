'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { lookupQuery } from '@/shared/pickers/api';
import { CustomerPicker, VehiclePicker } from '@/shared/pickers/pickers';
import { Button } from '@/shared/ui/button';
import { Checkbox, DateTimeInput, DecimalInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Field } from '@/shared/ui/field';
import { Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import { type NewRequest, useCreateRequest } from '../api';
import { hasPlace } from '../rules';

const methods = ['roadside', 'onsite', 'pickup', 'dropoff', 'tow', 'undecided'] as const;

export function NewRequest() {
  const t = useTranslations('scheduling.new');
  const locale = useLocale();
  const toast = useToast();
  const create = useCreateRequest();
  const services = useQuery(lookupQuery('service')).data?.items ?? [];
  const [customer, setCustomer] = useState<string | null>(null);
  const [vehicle, setVehicle] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [issue, setIssue] = useState('');
  const [priority, setPriority] = useState<NewRequest['priority']>('scheduled');
  const [method, setMethod] = useState<NewRequest['method']>('undecided');
  const [place, setPlace] = useState({ address: '', lat: '', lon: '' });
  const [preferred, setPreferred] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [made, setMade] = useState<{ id: string; similar: string[] } | null>(null);
  const placeOk = hasPlace(place);
  const complete = !!vehicle && picked.length > 0 && !!issue.trim() && placeOk;
  const need = (ok: boolean) => (tried && !ok ? { message: 'required' } : undefined);

  if (made)
    return (
      <div className="grid max-w-2xl gap-4">
        <h1 className="text-3xl font-bold">{t('saved')}</h1>
        {made.similar.length > 0 && (
          <section role="alert" className="grid gap-2 rounded-md bg-waiting-bg p-4 text-waiting-fg">
            <h2 className="font-semibold">{t('duplicateTitle')}</h2>
            <p className="text-sm">{t('duplicateHelp')}</p>
            <ul className="grid gap-1">
              {made.similar.map((id) => (
                <li key={id}>
                  <Link className="underline" href={`/requests/${id}` as Route}>
                    <Ref>{id}</Ref>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="text-sm text-muted">{t('formsNote')}</p>
        <div className="flex gap-3">
          <Button asChild variant="primary">
            <Link href={`/requests/${made.id}` as Route}>{t('open')}</Link>
          </Button>
          <Button onClick={() => setMade(null)}>{t('another')}</Button>
        </div>
      </div>
    );

  return (
    <form
      noValidate
      className="grid max-w-4xl gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!complete) return;
        create.mutate(
          {
            ...(customer ? { customer } : {}),
            vehicle: vehicle!,
            service_ids: picked,
            issue: issue.trim(),
            priority,
            method,
            ...(place.address.trim() ? { address: place.address.trim() } : {}),
            ...(place.lat && place.lon ? { lat: Number(place.lat), lon: Number(place.lon) } : {}),
            ...(preferred ? { preferred_at: preferred } : {}),
          },
          {
            onSuccess: (r) => {
              toast(t('saved'));
              setMade({ id: r.id, similar: r.related ?? [] });
            },
          },
        );
      }}
    >
      <header className="grid gap-1">
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted">{t('intro')}</p>
      </header>
      {tried && !complete && (
        <p role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger-fg">
          {t('required')}
        </p>
      )}
      <Section title={t('customer')}>
        <div className="sm:grid-cols-2 grid gap-4">
          <Field label={t('customer')}>
            <CustomerPicker value={customer} onChange={setCustomer} />
          </Field>
          <Field label={t('vehicle')} required error={need(!!vehicle)}>
            <VehiclePicker value={vehicle} onChange={setVehicle} />
          </Field>
        </div>
      </Section>
      <Section title={t('services')}>
        <fieldset className="grid gap-1">
          <legend className="sr-only">{t('services')}</legend>
          {services.length === 0 && <p className="text-sm text-muted">{t('servicesEmpty')}</p>}
          {services.map((s) => (
            <Checkbox
              key={s.id}
              label={locale === 'ar' ? s.label_ar : s.label_en}
              checked={picked.includes(s.id)}
              onChange={(on) => setPicked(on ? [...picked, s.id] : picked.filter((x) => x !== s.id))}
            />
          ))}
          {tried && picked.length === 0 && <p className="text-sm text-danger-fg">{t('servicesEmpty')}</p>}
        </fieldset>
        <Field label={t('issue')} required error={need(!!issue.trim())}>
          <TextArea value={issue} onChange={(e) => setIssue(e.target.value)} />
        </Field>
        <div className="sm:grid-cols-2 grid gap-4">
          <Field label={t('priority')} required>
            <Select
              bare
              value={priority}
              onChange={(v) => setPriority(v as 'scheduled')}
              options={(['scheduled', 'emergency'] as const).map((p) => ({
                value: p,
                label: t(`priorities.${p}`),
              }))}
            />
          </Field>
          <Field label={t('method')} required>
            <Select
              bare
              value={method}
              onChange={(v) => setMethod(v as 'tow')}
              options={methods.map((m) => ({ value: m, label: t(`methods.${m}`) }))}
            />
          </Field>
        </div>
        <Field label={t('preferred')}>
          <DateTimeInput value={preferred} onChange={setPreferred} />
        </Field>
      </Section>
      <Section title={t('place')}>
        <Field label={t('address')} error={tried && !placeOk ? { message: 'required' } : undefined}>
          <TextInput
            value={place.address}
            onChange={(e) => setPlace({ ...place, address: e.target.value })}
          />
        </Field>
        <div className="sm:grid-cols-2 grid gap-4">
          <Field label={t('lat')}>
            <DecimalInput value={place.lat} onChange={(lat) => setPlace({ ...place, lat })} />
          </Field>
          <Field label={t('lon')}>
            <DecimalInput value={place.lon} onChange={(lon) => setPlace({ ...place, lon })} />
          </Field>
        </div>
        {tried && !placeOk && (
          <p role="alert" className="text-sm text-danger-fg">
            {t('needPlace')}
          </p>
        )}
      </Section>
      <div>
        <Button type="submit" variant="primary" busy={create.isPending}>
          {t('save')}
        </Button>
      </div>
    </form>
  );
}
