'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Select, TextArea } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type QcReport,
  releaseExceptionsQuery,
  reportVotesQuery,
  useDecideReport,
  useDisclose,
  useRouteReport,
} from '../api';
import { conditionalSeats, resultsOffered } from '../rules';

const tone = { waiting: 'waiting', agreed: 'success', declined: 'danger' } as const;

function Consequence({ report, routed }: { report: QcReport; routed: boolean }) {
  const t = useTranslations('quality');
  const route = useRouteReport(report);
  const [made, setMade] = useState<{ corrective_work: string; task: string } | null>(null);
  return (
    <Section title={t('consequence')}>
      {report.result === 'pass' ? (
        <p className="text-muted">{t('none')}</p>
      ) : made ? (
        <ul className="grid gap-1 text-sm">
          <li>
            {t('corrective')}:{' '}
            <Link className="underline" href={`/work-orders/${made.corrective_work}` as Route}>
              <Ref>{made.corrective_work.slice(0, 8)}</Ref>
            </Link>
          </li>
          <li>
            {t('taskFor')}:{' '}
            <Link className="underline" href={`/work/${made.task}` as Route}>
              <Ref>{made.task.slice(0, 8)}</Ref>
            </Link>
          </li>
        </ul>
      ) : (
        <div>
          <Button
            busy={route.isPending}
            onClick={() => route.mutate(undefined, { onSuccess: (r) => setMade(r as never) })}
          >
            {t('showConsequence')}
          </Button>
        </div>
      )}
      {routed && report.result === 'fail' && !made && <span hidden />}
    </Section>
  );
}

function Decide({ report, onClose }: { report: QcReport; onClose: () => void }) {
  const t = useTranslations('quality');
  const toast = useToast();
  const decide = useDecideReport(report);
  const offered = resultsOffered(report);
  const [result, setResult] = useState<'pass' | 'fail' | 'conditional'>(offered[0]!);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('decideTitle')}
      facts={[
        { label: t('thisReport'), value: <Ref>{report.id.slice(0, 8)}</Ref> },
        { label: t('critical'), value: report.critical ? t('critical') : '—' },
        { label: 'v', value: report.version },
      ]}
      confirm={t(`outcomes.${result}`)}
      danger={result === 'fail'}
      command={decide}
      input={() => ({ result })}
      onDone={() => toast(t('decided'))}
    >
      <Field label={t('outcome')} required>
        <Select
          bare
          value={result}
          onChange={(r) => setResult(r as 'pass')}
          options={offered.map((r) => ({ value: r, label: t(`outcomes.${r}`) }))}
        />
      </Field>
      {report.critical && (
        <p role="note" className="text-sm text-danger-fg">
          {t('noConditional')}
        </p>
      )}
    </Decision>
  );
}

/** What a QCManager decides on a report, what that led to, and the three seats of a conditional release. */
export function ReportPanel({ report, roles }: { report: QcReport; roles: string[] }) {
  const t = useTranslations('quality');
  const toast = useToast();
  const manager = roles.includes('QCManager');
  const [open, setOpen] = useState(false);
  const [disclosing, setDisclosing] = useState(false);
  const exceptions = useQuery(releaseExceptionsQuery(report.id));
  const votes = useQuery({ ...reportVotesQuery(), enabled: report.result === 'conditional' });
  const disclose = useDisclose(report);
  const [findings, setFindings] = useState('');
  const seats = conditionalSeats(votes.data?.items ?? [], exceptions.data?.items[0], report.id);
  return (
    <div className="grid gap-6">
      <Section
        title={t('decision')}
        action={
          manager && report.result === 'draft' ? (
            <Button variant="primary" onClick={() => setOpen(true)}>
              {t('decide')}
            </Button>
          ) : undefined
        }
      >
        <p>
          {t('reportResult')}:{' '}
          <ToneBadge
            tone={report.result === 'pass' ? 'success' : report.result === 'fail' ? 'danger' : 'waiting'}
          >
            {t(`results.${report.result}`)}
          </ToneBadge>
        </p>
        {report.critical && (
          <p role="note" className="text-sm text-danger-fg">
            {t('noConditional')}
          </p>
        )}
      </Section>
      {report.result !== 'draft' && <Consequence report={report} routed={false} />}
      {report.result === 'conditional' && (
        <Section title={t('seats')}>
          <dl className="sm:grid-cols-3 grid gap-2">
            {(['technical', 'operations', 'customer'] as const).map((s) => (
              <div key={s} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                <dt className="font-semibold">{t(`seat.${s}`)}</dt>
                <dd>
                  <ToneBadge tone={tone[seats[s]]}>{t(`seatState.${seats[s]}`)}</ToneBadge>
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      {roles.includes('QC') && !report.critical && report.result !== 'draft' && (
        <Section title={t('disclose')}>
          <p className="text-sm text-muted">{t('discloseHelp')}</p>
          <div>
            <Button onClick={() => setDisclosing(true)}>{t('disclose')}</Button>
          </div>
          {disclosing && (
            <Decision
              open
              onOpenChange={setDisclosing}
              title={t('disclose')}
              facts={[{ label: 'v', value: report.version }]}
              confirm={t('disclose')}
              command={disclose}
              input={() => ({ findings: findings.trim() })}
              ready={!!findings.trim()}
              onDone={() => toast(t('disclosed'))}
            >
              <Field label={t('discloseFindings')} required>
                <TextArea value={findings} onChange={(e) => setFindings(e.target.value)} />
              </Field>
            </Decision>
          )}
        </Section>
      )}
      {open && <Decide report={report} onClose={() => setOpen(false)} />}
    </div>
  );
}
