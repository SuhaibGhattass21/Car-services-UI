'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Banknote,
  Calculator,
  FileText,
  Filter,
  HandCoins,
  Hourglass,
  type LucideIcon,
  ShieldCheck,
  Star,
  Timer,
  TrendingUp,
  Truck,
  Undo2,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { useWord } from '@/shared/i18n/word';
import { formatInt, formatMoney } from '@/shared/lib/money';
import type { Locale } from '@/shared/i18n/config';
import { formatDate } from '@/shared/lib/time';
import { ListPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { BarsPlot } from '@/shared/ui/plots';
import { DateInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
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

const icons: Record<ReportKey, LucideIcon> = {
  funnel: Filter,
  response: Timer,
  operations: Truck,
  backlog: Hourglass,
  quotations: FileText,
  quality: ShieldCheck,
  callbacks: Undo2,
  satisfaction: Star,
  finance: Banknote,
  payables: HandCoins,
  profitability: TrendingUp,
  workforce: Users,
  accountant: Calculator,
};

export function ReportsIndex() {
  const t = useTranslations('reports');
  const roles = useSession().roles;
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleReports(roles).map((k) => {
          const Icon = icons[k];
          return (
            <li key={k} className="rise">
              <Link
                href={`/reports/${k}` as Route}
                aria-describedby={`report-${k}`}
                aria-label={t(`names.${k}`)}
                className="lift flex h-full items-center gap-4 rounded-card border border-line bg-surface p-4 shadow-card"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-md bg-accent-soft text-brand">
                  <Icon aria-hidden className="size-6" />
                </span>
                <span className="grid gap-0.5">
                  <span className="font-semibold">{t(`names.${k}`)}</span>
                  <span id={`report-${k}`} className="text-sm text-muted">
                    {t(`lines.${k}`)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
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

/** A figure with its unit beside it: money, a percentage, minutes or a plain count. */
function useFormat() {
  const locale = useLocale() as Locale;
  const word = useWord();
  return (n: number, unit: string | undefined) =>
    unit === 'egp'
      ? formatMoney(n, locale)
      : unit === 'percent'
        ? `${formatInt(n, locale)}%`
        : unit === 'minutes'
          ? `${formatInt(n, locale)} ${word('minutes')}`
          : formatInt(n, locale);
}

/** Big figures first. Figures of one unit share a chart; two units never share an axis. */
function Figures({ metrics, label }: { metrics: Metric[]; label: string }) {
  const word = useWord();
  const t = useTranslations('reports');
  const format = useFormat();
  const charts = [...new Set(metrics.map((m) => m.unit))]
    .map((unit) => ({
      unit,
      rows: metrics
        .filter((m) => m.unit === unit)
        .flatMap((m) =>
          noRate(m) || valueOf(m) === null ? [] : [{ name: word(m.code), value: valueOf(m)! }],
        ),
    }))
    .filter((c) => c.rows.length > 1);
  return (
    <div className="grid gap-6">
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <li key={m.code} className="grid content-start gap-1 rounded-md border border-line bg-surface p-4">
            <span className="font-semibold text-muted">{word(m.code)}</span>
            {noRate(m) || valueOf(m) === null ? (
              <span className="font-semibold">{t('noRate')}</span>
            ) : (
              <span className="text-2xl font-bold">
                <bdi>{format(valueOf(m)!, m.unit)}</bdi>
              </span>
            )}
            {m.count != null && m.count > 0 && (
              <span className="text-sm text-muted">{t('records', { n: m.count })}</span>
            )}
          </li>
        ))}
      </ul>
      {charts.map((c) => (
        <BarsPlot
          key={c.unit}
          ordered
          points={c.rows}
          label={charts.length > 1 ? `${label} · ${word(c.unit)}` : label}
          series={word(c.unit)}
          format={(n) => format(n, c.unit)}
        />
      ))}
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
      <PageTitle>{t(`names.${keyName}`)}</PageTitle>
      <p className="text-muted">{t(`lines.${keyName}`)}</p>
      <Section title={t('period')}>
        <div className="grid gap-3 md:grid-cols-3">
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
                {t('headline', { from: formatDate(w.starts, locale), to: formatDate(w.ends, locale) })}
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
