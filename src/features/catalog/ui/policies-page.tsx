'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWord } from '@/shared/i18n/word';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, DecimalInput, MoneyInput, TextArea, TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { NotConfigured } from '@/shared/ui/page-state';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type Policy, policiesQuery, useCreatePolicy } from '../api';

/** Every pricing value starts empty (R-22): only what the person types is sent. */
function NewPolicy() {
  const t = useTranslations('catalog.policies');
  const toast = useToast();
  const router = useRouter();
  const create = useCreatePolicy();
  const [family, setFamily] = useState('');
  const [scope, setScope] = useState('');
  const [revision, setRevision] = useState('');
  const [fixed, setFixed] = useState<number | null>(null);
  const [minimum, setMinimum] = useState<number | null>(null);
  const [rate, setRate] = useState('');
  const [components, setComponents] = useState('');
  const [rounding, setRounding] = useState('');
  const [json, setJson] = useState('');
  const [effective, setEffective] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const pricing = family.trim() === 'pricing';
  let values: Record<string, unknown> | null = null;
  if (pricing) {
    const v: Record<string, unknown> = {
      ...(fixed !== null && { fixed_minor: fixed }),
      ...(minimum !== null && { minimum_minor: minimum }),
      ...(rate && { rate: Number(rate) }),
      ...(components.trim() && {
        eligible_components: components
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
      }),
      ...(rounding.trim() && { rounding_method: rounding.trim() }),
    };
    values = Object.keys(v).length ? v : null;
  } else {
    try {
      const parsed = JSON.parse(json);
      values =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Object.keys(parsed).length
          ? parsed
          : null;
    } catch {
      values = null;
    }
  }
  const complete = !!family.trim() && !!scope.trim() && /^[1-9]\d*$/.test(revision) && values !== null;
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
              if (!complete || !values) return;
              create.mutate(
                {
                  family: family.trim(),
                  scope: scope.trim(),
                  revision: Number(revision),
                  values: values as Policy['values'],
                  ...(effective ? { effective_at: effective } : {}),
                },
                {
                  onSuccess: (r) => {
                    close();
                    toast(t('created'));
                    router.push(`/settings/policies/${r.id}` as never);
                  },
                },
              );
            }}
          >
            <Field
              label={t('family')}
              required
              error={tried && !family.trim() ? { message: 'required' } : undefined}
            >
              <TextInput dir="ltr" value={family} onChange={(e) => setFamily(e.target.value)} />
            </Field>
            <Field
              label={t('scope')}
              required
              error={tried && !scope.trim() ? { message: 'required' } : undefined}
            >
              <TextInput dir="ltr" value={scope} onChange={(e) => setScope(e.target.value)} />
            </Field>
            <Field
              label={t('revision')}
              required
              error={tried && !/^[1-9]\d*$/.test(revision) ? { message: 'required' } : undefined}
            >
              <DecimalInput value={revision} onChange={setRevision} />
            </Field>
            <Field label={t('effective')}>
              <DateTimeInput value={effective} onChange={setEffective} />
            </Field>
            {pricing ? (
              <>
                <Field label={t('fixed')}>
                  <MoneyInput value={fixed} onChange={setFixed} />
                </Field>
                <Field label={t('minimum')}>
                  <MoneyInput value={minimum} onChange={setMinimum} />
                </Field>
                <Field label={t('rate')}>
                  <DecimalInput value={rate} onChange={setRate} />
                </Field>
                <Field label={t('rounding')}>
                  <TextInput dir="ltr" value={rounding} onChange={(e) => setRounding(e.target.value)} />
                </Field>
                <div className="md:col-span-2">
                  <Field label={t('components')}>
                    <TextInput dir="ltr" value={components} onChange={(e) => setComponents(e.target.value)} />
                  </Field>
                </div>
              </>
            ) : (
              <div className="md:col-span-2">
                <Field label={t('json')} error={tried && !values ? { message: 'invalid' } : undefined}>
                  <TextArea dir="ltr" rows={6} value={json} onChange={(e) => setJson(e.target.value)} />
                </Field>
              </div>
            )}
            {tried && !values && (
              <p role="alert" className="text-sm text-danger-fg md:col-span-2">
                {pricing ? t('needsOne') : t('jsonErr')}
              </p>
            )}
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

const byRevision = (a: Policy, b: Policy) => b.revision - a.revision;

export function PoliciesPage() {
  const word = useWord();
  const t = useTranslations('catalog.policies');
  const query = useQuery(policiesQuery());
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <NewPolicy />
      </div>
      <QueryView query={query} empty={t('none')}>
        {(page) => {
          const families = [...new Set(page.items.map((p) => `${p.family}\u0000${p.scope}`))].sort();
          const hasPricing = page.items.some((p) => p.family === 'pricing' && p.state === 'approved');
          return (
            <div className="grid gap-6">
              {!hasPricing && <NotConfigured decision="OP-04" />}
              {families.map((key) => {
                const [family, scope] = key.split('\u0000');
                const all = page.items
                  .filter((p) => p.family === family && p.scope === scope)
                  .sort(byRevision);
                const active = all.find((p) => p.state === 'approved');
                const history = all.filter((p) => p !== active);
                return (
                  <section
                    key={key}
                    aria-label={`${word(family!)} ${word(scope!)}`}
                    className="grid gap-3 rounded-card border border-line bg-surface p-5"
                  >
                    <h2 className="text-xl font-semibold">{`${word(family!)} · ${word(scope!)}`}</h2>
                    <div className="grid gap-1">
                      <h3 className="text-sm font-semibold text-muted">{t('active')}</h3>
                      {active ? <Row p={active} /> : <NotConfigured decision="OP-04" />}
                    </div>
                    {history.length > 0 && (
                      <div className="grid gap-1">
                        <h3 className="text-sm font-semibold text-muted">{t('history')}</h3>
                        {history.map((p) => (
                          <Row key={p.id} p={p} />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          );
        }}
      </QueryView>
    </div>
  );
}

function Row({ p }: { p: Policy }) {
  const t = useTranslations('catalog.policies');
  return (
    <div className="openable flex items-center justify-between gap-3 rounded-md border border-line px-4 py-2">
      <Link
        href={`/settings/policies/${p.id}` as never}
        className="font-semibold after:absolute after:inset-0 after:content-['']"
      >
        {`${t('revision')} ${p.revision}`}
      </Link>
      <StatusBadge entity="policy" state={p.state} />
    </div>
  );
}
