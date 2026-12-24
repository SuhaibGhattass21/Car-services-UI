'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { formatInt, formatMoney } from '@/shared/lib/money';
import type { Locale } from '@/shared/i18n/config';
import { ListPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { BarChartCard } from '@/shared/ui/chart';
import { DateInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { type Metric, departmentOptionsQuery, reportQuery } from '../api';
import {
  type ReportKey,
  groups,
  isEvaluation,
  isReportKey,
  lastDays,
  mayDrill,
  mayRead,
  noRate,
  provisional,
  valueOf,
  visibleReports,
} from '../rules';

export function ReportsIndex() {
  const t = useTranslations('reports');
  const roles = useSession().roles;
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <p className="text-muted">{t('help')}</p>
      <ul className="sm:grid-cols-2 grid gap-3 lg:grid-cols-3">
        {visibleReports(roles).map((k) => (
          <li key={k}>
            <Link
              href={`/reports/${k}` as Route}
              className="openable grid min-h-20 content-center gap-1 rounded-card border border-line bg-surface p-4 font-semibold shadow-card"
            >
              {t(`names.${k}`)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const drill: Partial<Record<ReportKey, string>> = {
  funnel: '/requests',
  operations: '/jobs',
  backlog: '/jobs',
  quotations: '/quotes',
  quality: '/quality',
  callbacks: '/support',
  satisfaction: '/support/ratings',
  finance: '/finance/payments',
  payables: '/finance/settlements',
  profitability: '/finance/invoices',
  workforce: '/people',
  response: '/dispatch',
};

function useFormat(unit: string | undefined) {
  const locale = useLocale() as Locale;
  return (n: number) => (unit === 'egp' ? formatMoney(n, locale) : formatInt(n, locale));
}

function Figures({ metrics, label }: { metrics: Metric[]; label: string }) {
  const t = useTranslations('reports');
  const unit = metrics[0]?.unit;
  const format = useFormat(unit);
  const rows = metrics.flatMap((m) =>
    noRate(m) || valueOf(m) === null ? [] : [{ name: m.code, value: valueOf(m)! }],
  );
  return (
    <div className="grid gap-4">
      <ul className="sm:grid-cols-2 grid gap-2">
        {metrics.map((m) => (
          <li key={m.code} className="grid gap-1 rounded-md border border-line bg-surface p-3">
            <span className="text-sm text-muted">{m.code}</span>
            {noRate(m) || valueOf(m) === null ? (
              <span className="font-semibold">{t('noRate')}</span>
            ) : (
              <span className="text-3xl font-bold" dir="ltr">
                {format(valueOf(m)!)}
              </span>
            )}
            {m.count != null && m.count > 0 && (
              <span className="text-sm text-muted">{t('records', { n: m.count })}</span>
            )}
            <span className="text-sm text-muted">{m.unit}</span>
          </li>
        ))}
      </ul>
      {rows.length > 0 && <BarChartCard rows={rows} label={label} format={format} />}
    </div>
  );
}

export function ReportPage({ keyName }: { keyName: string }) {
  const t = useTranslations('reports');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [w, setW] = useState(() => lastDays(today));
  const [department, setDepartment] = useState<string | null>(null);
  const departments = useQuery(departmentOptionsQuery());
  const ok = isReportKey(keyName) && mayRead(keyName, roles);
  const query = useQuery({
    ...reportQuery(keyName, { ...w, ...(department ? { department } : {}) }),
    enabled: ok,
  });
  if (!isReportKey(keyName)) return <p role="alert">{t('unknown')}</p>;
  if (!ok) return <p role="alert">{t('forbidden')}</p>;
  const open = provisional(w, today);
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold">{t(`names.${keyName}`)}</h1>
      <Section title={t('period')}>
        <div className="sm:grid-cols-3 grid gap-3">
          <Field label={t('from')}>
            <DateInput value={w.starts} onChange={(d) => d && setW({ ...w, starts: d })} />
          </Field>
          <Field label={t('until')}>
            <DateInput value={w.ends} onChange={(d) => d && setW({ ...w, ends: d })} />
          </Field>
          <Field label={t('department')}>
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
              placeholder={t('allDepartments')}
            />
          </Field>
        </div>
        <ToneBadge tone={open ? 'waiting' : 'success'}>{open ? t('provisional') : t('final')}</ToneBadge>
      </Section>
      <QueryView query={query} empty={t('noData')}>
        {(page) => {
          const metrics = page.items;
          if (metrics.length === 0) return <p className="text-muted">{t('noData')}</p>;
          const split = keyName === 'workforce' ? groups(metrics) : [{ group: '', rows: metrics }];
          return (
            <>
              <p className="text-sm text-muted">
                {t('headline', { unit: metrics[0]?.unit ?? '', from: w.starts, to: w.ends })}
              </p>
              {split.map((g) => (
                <Section
                  key={g.group}
                  title={
                    keyName === 'workforce'
                      ? g.rows.some(isEvaluation)
                        ? t('evaluation')
                        : t('measured')
                      : t('metrics')
                  }
                >
                  {keyName === 'workforce' && (
                    <p className="text-sm text-muted">
                      {g.rows.some(isEvaluation) ? t('evaluationNote') : t('measuredNote')}
                    </p>
                  )}
                  <Figures metrics={g.rows} label={t(`names.${keyName}`)} />
                </Section>
              ))}
              {mayDrill(roles) && drill[keyName] && (
                <Link className="w-fit underline" href={drill[keyName] as Route}>
                  {t('drill')}
                </Link>
              )}
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
