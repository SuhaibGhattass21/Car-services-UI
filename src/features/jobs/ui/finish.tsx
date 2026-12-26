'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { usePlates, VehicleCell } from '@/shared/pickers/vehicle-cell';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import type { MenuAction } from '@/shared/ui/record';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Job,
  jobInvoicesQuery,
  qcReportsQuery,
  requestItemsQuery,
  serviceOptionsQuery,
  useClose,
  useLinked,
  useReclassify,
  useRelease,
  useReopen,
  useTerminate,
  workOrdersQuery,
} from '../api';
import { closingList, menuActions, primaryAction } from '../rules';

const tone = { done: 'success', open: 'waiting', na: 'neutral' } as const;

export function ClosingList({ job }: { job: Job }) {
  const t = useTranslations('jobs.finish');
  const work = useQuery(workOrdersQuery(job.id));
  const invoices = useQuery(jobInvoicesQuery(job.id));
  const reports = useQuery(qcReportsQuery());
  const list = closingList({
    work: work.data?.items ?? [],
    reports: reports.data?.items ?? [],
    invoices: invoices.data?.items ?? [],
    custody: !!job.custody,
    returned: job.state === 'released' || job.state === 'closed',
  });
  return (
    <Section title={t('list')}>
      <p className="text-sm text-muted">{t('listHelp')}</p>
      <ul className="grid gap-2 md:grid-cols-2">
        {list.map((s) => (
          <li
            key={s.step}
            className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
          >
            <span className="font-semibold">{t(`steps.${s.step}`)}</span>
            <ToneBadge tone={tone[s.state]}>{t(`states.${s.state}`)}</ToneBadge>
          </li>
        ))}
      </ul>
    </Section>
  );
}

type Which = 'release' | 'close' | 'terminate' | 'reclassify' | 'linked' | 'reopen';

/** The header's primary action, its menu and the dialogs they open. Hidden for a role that may not act. */
export function useJobActions(
  job: Job,
  roles: string[],
): { primary?: ReactNode; actions: MenuAction[]; dialogs: ReactNode } {
  const t = useTranslations('jobs.finish');
  const [which, setWhich] = useState<Which | null>(null);
  const may = menuActions(job, roles);
  const main = primaryAction(job, roles);
  const close = () => setWhich(null);
  const menu: MenuAction[] = [
    ...(may.linked ? [{ id: 'linked', label: t('linked'), onSelect: () => setWhich('linked') }] : []),
    ...(may.reclassify
      ? [{ id: 'reclassify', label: t('reclassify'), onSelect: () => setWhich('reclassify') }]
      : []),
    ...(may.reopen ? [{ id: 'reopen', label: t('reopen'), onSelect: () => setWhich('reopen') }] : []),
    ...(may.terminate
      ? [{ id: 'terminate', label: t('terminate'), onSelect: () => setWhich('terminate'), danger: true }]
      : []),
  ];
  return {
    primary: main ? (
      <Button variant="primary" onClick={() => setWhich(main)}>
        {t(main)}
      </Button>
    ) : undefined,
    actions: menu,
    dialogs: which && <FinishDialog key={which} job={job} which={which} onClose={close} />,
  };
}

function useFacts(job: Job) {
  const t = useTranslations('jobs.finish');
  const plates = usePlates();
  return [
    { label: 'Ref', value: <Ref>{job.ref}</Ref> },
    { label: t('vehicle'), value: <VehicleCell id={job.vehicle} plates={plates} /> },
    { label: t('version'), value: job.version },
  ];
}

function FinishDialog({ job, which, onClose }: { job: Job; which: Which; onClose: () => void }) {
  const t = useTranslations('jobs.finish');
  const toast = useToast();
  const facts = useFacts(job);
  const release = useRelease(job);
  const closeJob = useClose(job);
  const terminate = useTerminate(job);
  const reclassify = useReclassify(job);
  const linked = useLinked(job);
  const reopen = useReopen(job);
  const items = useQuery({ ...requestItemsQuery(job.request), enabled: which === 'reclassify' });
  const services = useQuery({
    ...serviceOptionsQuery(),
    enabled: which === 'reclassify' || which === 'linked',
  });
  const [item, setItem] = useState('');
  const [service, setService] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [exception, setException] = useState('');
  const locale = useLocale() as 'ar' | 'en';
  const lang = (s: { name_ar: string; name_en: string }) => (locale === 'ar' ? s.name_ar : s.name_en);
  const svc = (services.data?.items ?? []).map((s) => ({ value: s.id, label: lang(s) }));
  const base = { open: true, onOpenChange: (o: boolean) => !o && onClose(), facts };
  const reason = { label: t('reason'), required: true };
  if (which === 'release')
    return (
      <Decision
        {...base}
        title={t('releaseTitle')}
        confirm={t('release')}
        command={release}
        input={() => undefined}
        onDone={() => toast(t('released'))}
      >
        <p className="text-sm text-muted">{t('releaseHelp')}</p>
      </Decision>
    );
  if (which === 'close')
    return (
      <Decision
        {...base}
        title={t('closeTitle')}
        confirm={t('close')}
        command={closeJob}
        input={() => undefined}
        onDone={() => toast(t('closed'))}
      >
        <p className="text-sm text-muted">{t('closeHelp')}</p>
      </Decision>
    );
  if (which === 'terminate')
    return (
      <Decision
        {...base}
        danger
        title={t('terminateTitle')}
        confirm={t('terminate')}
        reason={reason}
        command={terminate}
        input={(r) => ({ reason: r })}
        onDone={() => toast(t('terminated'))}
      >
        <p className="text-sm text-muted">{t('terminateHelp')}</p>
      </Decision>
    );
  if (which === 'reclassify')
    return (
      <Decision
        {...base}
        title={t('reclassifyTitle')}
        confirm={t('reclassify')}
        reason={reason}
        command={reclassify}
        input={(r) => ({ item, service, reason: r })}
        ready={!!item && !!service}
        onDone={() => toast(t('reclassified'))}
      >
        <p className="text-sm text-muted">{t('reclassifyHelp')}</p>
        <Field label={t('item')} required>
          <Select
            bare
            value={item}
            onChange={setItem}
            placeholder={t('pick')}
            options={
              (items.data as { items: { id: string; service: string }[] } | undefined)?.items.map((i) => ({
                value: i.id,
                label: svc.find((s) => s.value === i.service)?.label ?? i.id.slice(0, 8),
              })) ?? []
            }
          />
        </Field>
        <Field label={t('service')} required>
          <Select bare value={service} onChange={setService} placeholder={t('pick')} options={svc} />
        </Field>
      </Decision>
    );
  if (which === 'linked')
    return (
      <Decision
        {...base}
        title={t('linkedTitle')}
        confirm={t('linked')}
        reason={reason}
        command={linked}
        input={(r) => ({ service_ids: picked, reason: r })}
        ready={picked.length > 0}
        onDone={() => toast(t('linkedDone'))}
      >
        <p className="text-sm text-muted">{t('linkedHelp')}</p>
        <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
          {t('callback')}
        </p>
        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold">{t('services')}</legend>
          {svc.map((s) => (
            <Checkbox
              key={s.value}
              label={s.label}
              checked={picked.includes(s.value)}
              onChange={(on) => setPicked(on ? [...picked, s.value] : picked.filter((x) => x !== s.value))}
            />
          ))}
        </fieldset>
      </Decision>
    );
  return (
    <Decision
      {...base}
      title={t('reopenTitle')}
      confirm={t('reopen')}
      command={reopen}
      input={() => ({ exception_id: exception.trim() })}
      ready={/^[0-9a-f-]{36}$/i.test(exception.trim())}
      onDone={() => toast(t('reopened'))}
    >
      <p className="text-sm text-muted">{t('reopenHelp')}</p>
      <Field label={t('exception')} hint={t('exceptionHelp')} required>
        <RecordPicker kind="exception" value={exception} onChange={setException} />
      </Field>
    </Decision>
  );
}
