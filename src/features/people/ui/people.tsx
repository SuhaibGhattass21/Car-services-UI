'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { formatDate } from '@/shared/lib/time';
import { toE164 } from '@/shared/lib/phone';
import { Named, Pictured } from '@/shared/names/named';
import { ListPicker, StaffPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Checkbox, DateInput, Select, TextInput } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Staff,
  departmentOptionsQuery,
  staffListQuery,
  staffQuery,
  useAddStaff,
  useSuspend,
} from '../api';
import { byEmployment, employments, mayAdd, maySuspend, periodOf } from '../rules';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Add({ onClose }: { onClose: () => void }) {
  const locale = useLocale();
  const t = useTranslations('people');
  const toast = useToast();
  const add = useAddStaff();
  const departments = useQuery(departmentOptionsQuery());
  const [department, setDepartment] = useState<string | null>(null);
  const [manager, setManager] = useState<string | null>(null);
  const [v, setV] = useState({
    actor: '',
    no: '',
    name: '',
    phone: '',
    contact: '',
    job: '',
    employment: 'employee' as Staff['employment'],
    start: '',
    end: '',
    active: true,
  });
  const phone = toE164(v.phone);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('addTitle')}
      facts={[]}
      confirm={t('add')}
      command={add}
      input={() => ({
        actor: v.actor.trim(),
        employee_no: v.no.trim(),
        full_name: v.name.trim(),
        phone: phone!,
        department: department!,
        job_title: v.job.trim(),
        employment: v.employment,
        start_date: v.start,
        active: v.active,
        ...(manager ? { manager } : {}),
        ...(v.contact.trim() ? { contact: v.contact.trim() } : {}),
        ...(v.end ? { end_date: v.end } : {}),
      })}
      ready={
        uuid.test(v.actor.trim()) &&
        !!v.no.trim() &&
        !!v.name.trim() &&
        !!phone &&
        !!department &&
        !!v.job.trim() &&
        !!v.start
      }
      onDone={() => toast(t('added'))}
    >
      <Field label={t('actor')} hint={t('actorHelp')} required>
        <TextInput dir="ltr" value={v.actor} onChange={(e) => setV({ ...v, actor: e.target.value })} />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('number')} required>
          <TextInput dir="ltr" value={v.no} onChange={(e) => setV({ ...v, no: e.target.value })} />
        </Field>
        <Field label={t('name')} required>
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
        <Field label={t('contact')}>
          <TextInput value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} />
        </Field>
        <Field label={t('job')} required>
          <TextInput value={v.job} onChange={(e) => setV({ ...v, job: e.target.value })} />
        </Field>
        <Field label={t('employment')} required>
          <Select
            bare
            value={v.employment}
            onChange={(e) => setV({ ...v, employment: e as Staff['employment'] })}
            options={employments.map((x) => ({ value: x, label: t(`employments.${x}`) }))}
          />
        </Field>
        <Field label={t('startDate')} required>
          <DateInput value={v.start} onChange={(start) => setV({ ...v, start })} />
        </Field>
        <Field label={t('endDate')}>
          <DateInput value={v.end} onChange={(end) => setV({ ...v, end })} />
        </Field>
      </div>
      <Field label={t('department')} required>
        <ListPicker
          query={departments}
          options={(items) =>
            items.map((d) => ({ value: d.id, label: locale === 'ar' ? d.name_ar : d.name_en }))
          }
          thing={t('department')}
          things={t('department')}
          value={department}
          onChange={setDepartment}
          select
        />
      </Field>
      <Field label={t('manager')}>
        <StaffPicker value={manager} onChange={setManager} />
      </Field>
      <Checkbox label={t('active')} checked={v.active} onChange={(active) => setV({ ...v, active })} />
    </Decision>
  );
}

export function PeoplePage() {
  const locale = useLocale();
  const t = useTranslations('people');
  const roles = useSession().roles;
  const departments = useQuery(departmentOptionsQuery());
  const state = useQueueState([
    {
      key: 'department',
      label: t('department'),
      options: (departments.data?.items ?? []).map((d) => ({
        value: d.id,
        label: locale === 'ar' ? d.name_ar : d.name_en,
      })),
    },
    {
      key: 'employment',
      label: t('employment'),
      options: employments.map((x) => ({ value: x, label: t(`employments.${x}`) })),
    },
  ]);
  const query = useQuery(staffListQuery(state.filters.department, state.key));
  const narrowed = query.data
    ? {
        ...query,
        data: { ...query.data, items: byEmployment(query.data.items, state.filters.employment ?? '') },
      }
    : query;
  const [adding, setAdding] = useState(false);
  const columns: Column<Staff>[] = [
    {
      id: 'name',
      header: t('name'),
      cell: (s) => (
        <Pictured id={s.id} round>
          {s.full_name}
        </Pictured>
      ),
    },
    { id: 'job', header: t('job'), cell: (s) => s.job_title },
    {
      id: 'employment',
      header: t('employment'),
      cell: (s) => t(`employments.${s.employment}`),
      priority: 'low',
    },
    {
      id: 'active',
      header: '',
      cell: (s) => (s.active ? null : <ToneBadge tone="danger">{t('suspended')}</ToneBadge>),
    },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayAdd(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('add')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <Queue
        query={narrowed as never}
        state={state}
        columns={columns}
        rowHref={(s) => `/people/${s.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Add onClose={() => setAdding(false)} />}
    </div>
  );
}

function Suspend({ s, onClose }: { s: Staff; onClose: () => void }) {
  const t = useTranslations('people');
  const toast = useToast();
  const suspend = useSuspend(s);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('suspendTitle')}
      facts={[
        { label: t('name'), value: s.full_name },
        { label: t('number'), value: <Ref>{s.employee_no}</Ref> },
        { label: 'v', value: s.version },
      ]}
      confirm={t('suspend')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={suspend}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('suspendedDone'))}
    >
      <p className="text-sm text-muted">{t('suspendHelp')}</p>
    </Decision>
  );
}

export function PersonPage({ id }: { id: string }) {
  const t = useTranslations('people');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const staff = useQuery(staffQuery(id));
  const manager = useQuery({ ...staffQuery(staff.data?.manager ?? ''), enabled: !!staff.data?.manager });
  const [asking, setAsking] = useState(false);
  return (
    <QueryView query={staff} empty={t('empty')}>
      {(s) => {
        const p = periodOf(s);
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={s.full_name}
              subject={s.id}
              status={
                <ToneBadge tone={s.active ? 'success' : 'danger'}>
                  {s.active ? t('active') : t('suspended')}
                </ToneBadge>
              }
              at={s.updated_at}
              actions={
                maySuspend(roles, s)
                  ? [{ id: 'suspend', label: t('suspend'), onSelect: () => setAsking(true), danger: true }]
                  : []
              }
            />
            <Section title={t('record')}>
              <Facts
                items={[
                  { label: t('number'), value: <Ref>{s.employee_no}</Ref> },
                  { label: t('job'), value: s.job_title },
                  { label: t('employment'), value: t(`employments.${s.employment}`) },
                  {
                    label: t('manager'),
                    value: manager.data ? manager.data.full_name : s.manager ? <Named id={s.manager} /> : '—',
                  },
                  {
                    label: t('period'),
                    value: `${formatDate(p.from, locale)} → ${p.to ? formatDate(p.to, locale) : t('openEnded')}`,
                  },
                  { label: t('phone'), value: <Ref>{s.phone}</Ref> },
                  ...(s.contact ? [{ label: t('contact'), value: s.contact }] : []),
                ]}
              />
              <p className="text-sm text-muted">{t('noSalary')}</p>
            </Section>
            <Link className="w-fit text-sm underline" href={'/people' as Route}>
              {t('title')}
            </Link>
            {asking && <Suspend s={s} onClose={() => setAsking(false)} />}
          </div>
        );
      }}
    </QueryView>
  );
}
