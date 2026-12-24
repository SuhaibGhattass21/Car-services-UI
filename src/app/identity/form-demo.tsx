'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  Checkbox,
  Combobox,
  DateInput,
  DateTimeInput,
  DecimalInput,
  MoneyInput,
  PhoneInput,
  Segmented,
  Select,
  Switch,
  TextArea,
  TextInput,
} from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';

const keys = ['smouha', 'miami', 'agami', 'montaza'] as const;

/** Every form control once, with a hint, and one with an error. Nothing here is sent anywhere. */
export function FormDemo() {
  const t = useTranslations('identity.form');
  const [v, set] = useState({
    plate: '',
    note: '',
    qty: '',
    agree: false,
    alerts: true,
    kind: '',
    district: null as string | null,
    pay: 'cash',
    day: '',
    at: null as string | null,
    money: null as number | null,
    phone: null as string | null,
  });
  const up =
    <K extends keyof typeof v>(k: K) =>
    (x: (typeof v)[K]) =>
      set((s) => ({ ...s, [k]: x }));
  const options = keys.map((k) => ({ value: k, label: t(`districts.${k}`), hint: t(`districtHint.${k}`) }));
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Field label={t('plate')} hint={t('plateHint')}>
        <TextInput value={v.plate} onChange={(e) => up('plate')(e.target.value)} />
      </Field>
      <Field label={t('phone')} error={v.phone === null ? { message: 'phone' } : undefined} required>
        <PhoneInput value={v.phone} onChange={up('phone')} />
      </Field>
      <Field label={t('money')} hint={t('moneyHint')}>
        <MoneyInput value={v.money} onChange={up('money')} />
      </Field>
      <Field label={t('qty')}>
        <DecimalInput value={v.qty} onChange={up('qty')} />
      </Field>
      <Field label={t('district')} hint={t('districtHelp')}>
        <Combobox value={v.district} onChange={up('district')} options={options} />
      </Field>
      <Field label={t('kind')}>
        <Select
          value={v.kind}
          onChange={up('kind')}
          options={options.map(({ value, label }) => ({ value, label }))}
        />
      </Field>
      <Field label={t('pay')}>
        <Segmented
          label={t('pay')}
          value={v.pay}
          onChange={up('pay')}
          options={[
            { value: 'cash', label: t('cash') },
            { value: 'card', label: t('card') },
            { value: 'transfer', label: t('transfer') },
          ]}
        />
      </Field>
      <Field label={t('day')}>
        <DateInput value={v.day} onChange={up('day')} />
      </Field>
      <Field label={t('at')} hint={t('atHint')}>
        <DateTimeInput value={v.at} onChange={up('at')} />
      </Field>
      <Field label={t('note')}>
        <TextArea value={v.note} onChange={(e) => up('note')(e.target.value)} />
      </Field>
      <Field label={t('confirm')}>
        <Checkbox label={t('agree')} checked={v.agree} onChange={up('agree')} />
      </Field>
      <Field label={t('notify')}>
        <Switch label={t('alerts')} checked={v.alerts} onChange={up('alerts')} />
      </Field>
    </div>
  );
}
