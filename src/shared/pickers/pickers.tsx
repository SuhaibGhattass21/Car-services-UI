'use client';

import { type UseQueryResult, useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import type { RecordOf } from '@/shared/api/types';
import type { Page } from '@/shared/api/types';
import { Loader } from '@/shared/brand/loader';
import { formatDate } from '@/shared/lib/time';
import { Button } from '@/shared/ui/button';
import { Combobox, type Option, Select, TextInput } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import {
  customersQuery,
  districtOptionsQuery,
  policyOptionsQuery,
  lookupQuery,
  partnersQuery,
  staffQuery,
  vehiclesQuery,
} from './api';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Common {
  value: string | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
  placeholder?: string;
}

/** The last resort, and only when the role may not browse the list (403): type the id you were given. */
function IdField({
  thing,
  things,
  value,
  onChange,
}: {
  thing: string;
  things: string;
  value: string | null;
  onChange: Common['onChange'];
}) {
  const t = useTranslations('pickers');
  const [text, setText] = useState(value ?? '');
  return (
    <div className="grid gap-1.5">
      <TextInput
        dir="ltr"
        aria-label={t('idField', { thing })}
        placeholder={t('idField', { thing })}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const id = e.target.value.trim();
          onChange(uuid.test(id) ? id : null);
        }}
      />
      <p className="text-sm text-muted">{t('noBrowse', { things })}</p>
    </div>
  );
}

/** Loads a list, shows it in the combobox, and falls back to the id field on 403. */
export function ListPicker<T>({
  query,
  options,
  thing,
  things,
  value,
  onChange,
  disabled,
  placeholder,
  select,
  allowIdFallback = true,
}: Common & {
  query: UseQueryResult<Page<T> | { items: T[] }>;
  options: (items: T[]) => Option[];
  thing: string;
  things: string;
  /** A short list reads better as a plain select. */
  select?: boolean;
  allowIdFallback?: boolean;
}) {
  const t = useTranslations('pickers');
  if (query.isError && allowIdFallback && query.error instanceof ApiProblem && query.error.status === 403)
    return <IdField thing={thing} things={things} value={value} onChange={onChange} />;
  if (query.isError)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
        <span>{t('failed')}</span>
        <Button size="sm" onClick={() => void query.refetch()}>
          {t('retry')}
        </Button>
      </div>
    );
  if (!query.data) return <Loader label={t('loading')} />;
  const list = options(query.data.items);
  const unreadable = value && !list.some((o) => o.value === value);
  return (
    <div className="grid gap-1.5">
      {select ? (
        <Select
          value={value ?? ''}
          onChange={(v) => onChange(v || null)}
          options={list}
          disabled={disabled}
          placeholder={placeholder}
        />
      ) : (
        <Combobox
          value={value}
          onChange={onChange}
          options={list}
          disabled={disabled}
          placeholder={placeholder}
        />
      )}
      {unreadable && (
        <p className="text-sm text-muted">
          <Ref>{value}</Ref>
        </p>
      )}
    </div>
  );
}

/** Options of one reference family (G-07), in the page language. `parent` narrows by the chosen parent. */
export function LookupPicker({ family, parent, ...rest }: Common & { family: string; parent?: string }) {
  const locale = useLocale();
  const t = useTranslations('pickers');
  const query = useQuery(lookupQuery(family, parent));
  return (
    <ListPicker
      {...rest}
      query={query}
      thing={family}
      things={family}
      allowIdFallback={false}
      select={(query.data?.items.length ?? 0) <= 12}
      options={(items) =>
        items.map((l) => ({
          value: l.id,
          label: (locale === 'ar' ? l.label_ar : l.label_en) || l.label_en || t('nameHidden'),
        }))
      }
    />
  );
}

/** Make, then model. Choosing a make clears the model, because the old model belongs to another make. */
export function MakeModelPicker({
  value,
  onChange,
  makeFamily = 'make',
  modelFamily = 'model',
  disabled,
}: {
  value: { make: string | null; model: string | null };
  onChange: (next: { make: string | null; model: string | null }) => void;
  makeFamily?: string;
  modelFamily?: string;
  disabled?: boolean;
}) {
  const t = useTranslations('pickers');
  return (
    <div className="sm:grid-cols-2 grid gap-3">
      <label className="grid gap-1 text-sm font-semibold">
        {t('make')}
        <LookupPicker
          family={makeFamily}
          value={value.make}
          disabled={disabled}
          onChange={(make) => onChange({ make, model: null })}
        />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        {t('model')}
        {value.make ? (
          <LookupPicker
            key={value.make}
            family={modelFamily}
            parent={value.make}
            value={value.model}
            disabled={disabled}
            onChange={(model) => onChange({ ...value, model })}
          />
        ) : (
          <Select value="" onChange={() => {}} options={[]} disabled />
        )}
      </label>
    </div>
  );
}

/** Staff by name, with the job title and number to tell two of the same name apart. On 403, the id (G-06). */
export function StaffPicker(props: Common) {
  const t = useTranslations('pickers');
  return (
    <ListPicker
      {...props}
      query={useQuery(staffQuery())}
      thing={t('staff')}
      things={t('staffs')}
      options={(items) =>
        items.map((s) => ({ value: s.id, label: s.full_name, hint: `${s.job_title} · ${s.employee_no}` }))
      }
    />
  );
}

export function CustomerPicker(props: Common) {
  const t = useTranslations('pickers');
  const locale = useLocale() as 'ar' | 'en';
  return (
    <ListPicker
      {...props}
      query={useQuery(customersQuery())}
      thing={t('customer')}
      things={t('customers')}
      options={(items) =>
        items.map((c) => ({
          value: c.id,
          label: c.full_name,
          hint: `${t(`source.${c.source}`)} · ${t('registered', { date: formatDate(c.registered_at, locale) })}`,
        }))
      }
    />
  );
}

/** Vehicles by plate, with make, model and year underneath. Names come from the cached reference lists. */
export function VehiclePicker({
  filter,
  ...props
}: Common & { filter?: { make?: string; model?: string; color?: string } }) {
  const t = useTranslations('pickers');
  const locale = useLocale();
  const makes = useQuery(lookupQuery('make')).data?.items;
  const models = useQuery(lookupQuery('model')).data?.items;
  const name = (list: { id: string; label_en: string; label_ar: string }[] | undefined, id: string) => {
    const l = list?.find((x) => x.id === id);
    return l ? (locale === 'ar' ? l.label_ar : l.label_en) : '';
  };
  return (
    <ListPicker
      {...props}
      query={useQuery(vehiclesQuery(filter))}
      thing={t('vehicle')}
      things={t('vehicles')}
      options={(items) =>
        items.map((v) => ({
          value: v.id,
          label: v.plate,
          hint: [name(makes, v.make), name(models, v.model), v.model_year].filter(Boolean).join(' '),
        }))
      }
    />
  );
}

/**
 * Workshops, suppliers and tow partners who can take the work. The availability answer carries no name (see
 * backend-questions Q12), so each entry shows its kind, its availability and the start of its reference.
 */
export function PartnerPicker({ make, ...props }: Common & { make?: string }) {
  const t = useTranslations('pickers');
  return (
    <ListPicker
      {...props}
      query={useQuery(partnersQuery(make))}
      thing={t('partner')}
      things={t('partners')}
      allowIdFallback={false}
      options={(items) =>
        items.map((p) => ({
          value: p.id,
          label: `${t(`kind.${p.kind}`)} · ${p.id.slice(-4)}`,
          hint: p.availability,
        }))
      }
    />
  );
}

/** The district a request is in. Operations and SA pick by name; any other role types the id (as with staff). */
export function DistrictPicker(props: Common) {
  const t = useTranslations('pickers');
  return (
    <ListPicker
      {...props}
      query={useQuery(districtOptionsQuery())}
      thing={t('district')}
      things={t('districts')}
      options={(items) => items.map((d) => ({ value: d.id, label: d.name, hint: d.code }))}
    />
  );
}

/** The approved pricing policy a charge is made under. */
export function PolicyPicker(props: Common) {
  const t = useTranslations('pickers');
  return (
    <ListPicker
      {...props}
      query={useQuery(policyOptionsQuery())}
      thing={t('policy')}
      things={t('policies')}
      options={(items) =>
        (items as RecordOf<'policy'>[])
          .filter((p) => p.state === 'approved')
          .map((p) => ({ value: p.id, label: `${p.family} · ${p.scope}`, hint: `r${p.revision}` }))
      }
    />
  );
}
