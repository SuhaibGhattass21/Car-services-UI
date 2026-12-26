'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useSyncExternalStore, useState } from 'react';
import { accessQuery } from '@/shared/evidence/api';
import type { Locale } from '@/shared/i18n/config';
import { formatDateTime } from '@/shared/lib/time';
import { ListPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateInput, Select } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { departmentOptionsQuery, exportStatusQuery, useExport } from '../api';
import {
  type Asked,
  canAskAgain,
  canDownload,
  filtersOf,
  keep,
  lastDays,
  stillWorking,
  visibleReports,
} from '../rules';

const KEY = 'exports-asked';
const listeners = new Set<() => void>();
const read = (): string => {
  try {
    return sessionStorage.getItem(KEY) ?? '[]';
  } catch {
    return '[]';
  }
};
const write = (list: Asked[]) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage can be blocked: the list then lives only until reload */
  }
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useAsked = () => JSON.parse(useSyncExternalStore(subscribe, read, () => '[]')) as Asked[];

const tone = {
  queued: 'waiting',
  running: 'progress',
  ready: 'success',
  failed: 'danger',
  expired: 'neutral',
} as const;

function Row({ a, onAgain }: { a: Asked; onAgain: (a: Asked) => void }) {
  const t = useTranslations('reports');
  const x = useTranslations('reports.exports');
  const locale = useLocale() as Locale;
  const client = useQueryClient();
  const toast = useToast();
  const [live, setLive] = useState(true);
  const status = useQuery(exportStatusQuery(a.id, live));
  const job = status.data;
  if (job && !stillWorking(job.state) && live) setLive(false);
  return (
    <li className="grid gap-2 rounded-md border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">
          {t(`names.${a.report as 'funnel'}`)} · {a.format.toUpperCase()}
        </span>
        {job && <ToneBadge tone={tone[job.state]}>{x(`states.${job.state}`)}</ToneBadge>}
      </div>
      <QueryView query={status} empty={x('none')}>
        {(j) => (
          <div className="grid gap-2">
            {stillWorking(j.state) && <p className="text-sm text-muted">{x('working')}</p>}
            {j.state === 'failed' && <p className="text-sm">{x('failed')}</p>}
            {j.state === 'expired' && <p className="text-sm">{x('expired')}</p>}
            {j.expires && j.state === 'ready' && (
              <p className="text-sm text-muted">
                {x('expires')}: {formatDateTime(j.expires, locale)}
              </p>
            )}
            <div className="flex gap-2">
              {canDownload(j) && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={async () => {
                    const link = await client.fetchQuery(accessQuery(j.asset!, 'open'));
                    window.open(link.url, '_blank', 'noopener,noreferrer');
                    client.removeQueries({ queryKey: ['files', j.asset, 'access'] });
                    toast(x('downloaded'));
                  }}
                >
                  {x('download')}
                </Button>
              )}
              {canAskAgain(j) && (
                <Button size="sm" onClick={() => onAgain(a)}>
                  {x('again')}
                </Button>
              )}
            </div>
          </div>
        )}
      </QueryView>
    </li>
  );
}

export function ExportsPage() {
  const t = useTranslations('reports');
  const x = useTranslations('reports.exports');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const toast = useToast();
  const make = useExport();
  const asked = useAsked();
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [w, setW] = useState(() => lastDays(today));
  const reports = visibleReports(roles);
  const [report, setReport] = useState<string>(reports[0] ?? '');
  const [format, setFormat] = useState<'pdf' | 'xlsx'>('pdf');
  const [department, setDepartment] = useState<string | null>(null);
  const departments = useQuery(departmentOptionsQuery());
  const send = (what: Pick<Asked, 'report' | 'format' | 'filters'>) =>
    make.mutate(what, {
      onSuccess: (r) => {
        write(keep(JSON.parse(read()) as Asked[], { id: r.id, ...what }));
        toast(x('asked'));
      },
    });
  return (
    <div className="grid gap-6">
      <PageTitle>{x('title')}</PageTitle>
      <p className="text-muted">{x('help')}</p>
      <Section title={x('ask')}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={x('report')}>
            <Select
              bare
              value={report}
              onChange={setReport}
              options={reports.map((k) => ({ value: k, label: t(`names.${k}`) }))}
            />
          </Field>
          <Field label={x('format')}>
            <Select
              bare
              value={format}
              onChange={(f) => setFormat(f as 'pdf' | 'xlsx')}
              options={[
                { value: 'pdf', label: 'PDF' },
                { value: 'xlsx', label: 'Excel' },
              ]}
            />
          </Field>
          <Field label={x('from')}>
            <DateInput value={w.starts} onChange={(d) => d && setW({ ...w, starts: d })} />
          </Field>
          <Field label={x('until')}>
            <DateInput value={w.ends} onChange={(d) => d && setW({ ...w, ends: d })} />
          </Field>
          <Field label={x('department')}>
            <ListPicker
              query={departments}
              options={(items) =>
                items.map((d) => ({ value: d.id, label: locale === 'ar' ? d.name_ar : d.name_en }))
              }
              thing={x('department')}
              things={x('department')}
              value={department}
              onChange={setDepartment}
              select
              placeholder={t('allDepartments')}
            />
          </Field>
        </div>
        <div>
          <Button
            variant="primary"
            busy={make.isPending}
            disabled={!report}
            onClick={() => send({ report, format, filters: filtersOf({ ...w, department }) })}
          >
            {x('ask')}
          </Button>
        </div>
      </Section>
      <Section title={x('list')}>
        <p className="text-sm text-muted">{x('sessionNote')}</p>
        {asked.length === 0 ? (
          <p className="text-muted">{x('none')}</p>
        ) : (
          <ul className="grid gap-2">
            {asked.map((a) => (
              <Row
                key={a.id}
                a={a}
                onAgain={(o) => send({ report: o.report, format: o.format, filters: o.filters })}
              />
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
