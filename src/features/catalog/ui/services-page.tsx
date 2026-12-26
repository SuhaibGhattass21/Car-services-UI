'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LookupPicker } from '@/shared/pickers/pickers';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { DecimalInput, MoneyInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { useToast } from '@/shared/ui/toast';
import { type Service, policiesQuery, servicesQuery, templatesQuery, useCreateService } from '../api';

const priorities = ['emergency', 'scheduled', 'either'] as const;
const modes = ['fixed', 'range', 'review'] as const;

function NewService() {
  const t = useTranslations('catalog.services');
  const toast = useToast();
  const router = useRouter();
  const create = useCreateService();
  const templates = useQuery(templatesQuery(undefined, 'all-for-services')).data?.items ?? [];
  const policies = useQuery(policiesQuery()).data?.items ?? [];
  const [v, setV] = useState({
    code: '',
    revision: '',
    nameEn: '',
    nameAr: '',
    descEn: '',
    descAr: '',
    methods: '',
    minutes: '',
    priority: '',
    mode: '',
    workflow: '',
    intake: '',
    diagnosis: '',
    qc: '',
    pricing: '',
  });
  const [category, setCategory] = useState<string | null>(null);
  const [low, setLow] = useState<number | null>(null);
  const [high, setHigh] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof v) => (x: string) => setV((s) => ({ ...s, [k]: x }));
  const text = (k: keyof typeof v) => ({
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k)(e.target.value),
  });
  const need = (ok: boolean) => (tried && !ok ? { message: 'required' } : undefined);
  const tpl = (kind: string) =>
    templates.filter((x) => x.kind === kind).map((x) => ({ value: x.id, label: `${x.code} r${x.revision}` }));
  const range = v.mode === 'range';
  const complete =
    !!v.code.trim() &&
    /^[1-9]\d*$/.test(v.revision) &&
    !!category &&
    !!v.nameEn.trim() &&
    !!v.nameAr.trim() &&
    !!v.descEn.trim() &&
    !!v.descAr.trim() &&
    !!v.priority &&
    !!v.mode &&
    !!v.workflow &&
    !!v.intake &&
    !!v.qc &&
    !!v.pricing &&
    !!v.methods.trim() &&
    (!range || (low !== null && high !== null));
  return (
    <Adding label={t('create')} wide>
      {(close) => (
        <div className="grid gap-4">
          <form
            noValidate
            className="grid gap-4 md:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
              if (!complete || !category) return;
              create.mutate(
                {
                  code: v.code.trim(),
                  revision: Number(v.revision),
                  category,
                  name_en: v.nameEn.trim(),
                  name_ar: v.nameAr.trim(),
                  description_en: v.descEn.trim(),
                  description_ar: v.descAr.trim(),
                  priority: v.priority as Service['priority'],
                  methods: v.methods
                    .split(',')
                    .map((m) => m.trim())
                    .filter(Boolean),
                  price_mode: v.mode as Service['price_mode'],
                  ...(range ? { low: low!, high: high! } : {}),
                  ...(v.minutes ? { minutes: Number(v.minutes) } : {}),
                  workflow: v.workflow,
                  intake: v.intake,
                  ...(v.diagnosis ? { diagnosis: v.diagnosis } : {}),
                  qc: v.qc,
                  pricing: v.pricing,
                } as never,
                {
                  onSuccess: (r) => {
                    close();
                    toast(t('created'));
                    router.push(`/settings/services/${r.id}` as never);
                  },
                },
              );
            }}
          >
            <Field label={t('code')} required error={need(!!v.code.trim())}>
              <TextInput dir="ltr" {...text('code')} />
            </Field>
            <Field label={t('revision')} required error={need(/^[1-9]\d*$/.test(v.revision))}>
              <DecimalInput value={v.revision} onChange={set('revision')} />
            </Field>
            <Field label={t('nameEn')} required error={need(!!v.nameEn.trim())}>
              <TextInput dir="ltr" {...text('nameEn')} />
            </Field>
            <Field label={t('nameAr')} required error={need(!!v.nameAr.trim())}>
              <TextInput dir="rtl" {...text('nameAr')} />
            </Field>
            <Field label={t('descEn')} required error={need(!!v.descEn.trim())}>
              <TextArea dir="ltr" {...text('descEn')} />
            </Field>
            <Field label={t('descAr')} required error={need(!!v.descAr.trim())}>
              <TextArea dir="rtl" {...text('descAr')} />
            </Field>
            <Field label={t('category')} required error={need(!!category)}>
              <LookupPicker family="category" value={category} onChange={setCategory} />
            </Field>
            <Field label={t('priority')} required error={need(!!v.priority)}>
              <Select
                value={v.priority}
                onChange={set('priority')}
                placeholder={t('choose')}
                options={priorities.map((p) => ({ value: p, label: t(`priorities.${p}`) }))}
              />
            </Field>
            <Field label={t('priceMode')} required error={need(!!v.mode)}>
              <Select
                value={v.mode}
                onChange={set('mode')}
                placeholder={t('choose')}
                options={modes.map((p) => ({ value: p, label: t(`modes.${p}`) }))}
              />
            </Field>
            <Field label={t('methods')} required error={need(!!v.methods.trim())}>
              <TextInput dir="ltr" {...text('methods')} />
            </Field>
            {range && (
              <>
                <Field label={t('low')} required error={need(low !== null)}>
                  <MoneyInput value={low} onChange={setLow} />
                </Field>
                <Field label={t('high')} required error={need(high !== null)}>
                  <MoneyInput value={high} onChange={setHigh} />
                </Field>
              </>
            )}
            <Field label={t('minutes')}>
              <DecimalInput value={v.minutes} onChange={set('minutes')} />
            </Field>
            {(['workflow', 'intake', 'diagnosis', 'qc'] as const).map((k) => (
              <Field
                key={k}
                label={t(k)}
                required={k !== 'diagnosis'}
                error={k === 'diagnosis' ? undefined : need(!!v[k])}
              >
                <Select
                  value={v[k]}
                  onChange={set(k)}
                  placeholder={t('choose')}
                  options={tpl(k === 'qc' ? 'qc' : k)}
                />
              </Field>
            ))}
            <Field label={t('pricing')} required error={need(!!v.pricing)}>
              <Select
                value={v.pricing}
                onChange={set('pricing')}
                placeholder={t('choose')}
                options={policies.map((p) => ({
                  value: p.id,
                  label: `${p.family} · ${p.scope} r${p.revision}`,
                }))}
              />
            </Field>
            <div>
              <Button type="submit" variant="primary" busy={create.isPending}>
                {t('create')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </Adding>
  );
}

export function ServicesPage() {
  const t = useTranslations('catalog.services');
  const locale = useLocale();
  const state = useQueueState([]);
  const query = useQuery(servicesQuery());
  const columns: Column<Service>[] = [
    { id: 'name', header: t('name'), cell: (s) => (locale === 'ar' ? s.name_ar : s.name_en) },
    {
      id: 'code',
      header: t('code'),
      cell: (s) => <span dir="ltr">{`${s.code} r${s.revision}`}</span>,
      priority: 'low',
    },
    { id: 'priority', header: t('priority'), cell: (s) => t(`priorities.${s.priority}`), priority: 'low' },
    { id: 'active', header: t('active'), cell: (s) => (s.active ? t('active') : t('inactive')) },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <NewService />
      </div>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(s) => `/settings/services/${s.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}
