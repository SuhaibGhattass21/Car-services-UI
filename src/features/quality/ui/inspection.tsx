'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { Check, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type KeyboardEvent, useId, useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { FilledForm } from '@/shared/forms/filled-form';
import { useSheets } from '@/shared/forms/form-field';
import { labelOf } from '@/shared/forms/questions';
import { Word, useWord } from '@/shared/i18n/word';
import { cn } from '@/shared/lib/cn';
import { About, Named } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Select, TextArea } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { ReportPanel } from './report-decision';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { useUnsavedGuard } from '@/shared/ui/unsaved';
import {
  type WorkOrder,
  completedWorkQuery,
  criteriaQuery,
  reportsQuery,
  useInspect,
  workOrderQuery,
} from '../api';
import { type Result, type Row, canSend, keyResult, summary, toChecks } from '../rules';

export function QualityPage() {
  const word = useWord();
  const t = useTranslations('quality');
  const state = useQueueState([]);
  const work = useQuery(completedWorkQuery());
  const reports = useQuery(reportsQuery());
  const checked = new Set((reports.data?.items ?? []).map((r) => r.work));
  const waiting = work.data
    ? { ...work, data: { ...work.data, items: work.data.items.filter((w) => !checked.has(w.id)) } }
    : work;
  const columns: Column<WorkOrder>[] = [
    { id: 'ref', header: t('reference'), cell: (w) => <Ref>{w.ref}</Ref> },
    { id: 'car', header: word('vehicle'), cell: (w) => <About id={w.job} /> },
    { id: 'scope', header: t('scope'), cell: (w) => w.scope },
    { id: 'state', header: '', cell: () => t('check') },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <section aria-label={t('waiting')} className="grid gap-3">
        <h2 className="text-xl font-semibold">{t('waiting')}</h2>
        <Queue
          query={waiting as never}
          state={state}
          columns={columns}
          rowHref={(w) => `/quality/${w.id}`}
          label={t('waiting')}
          empty={t('noWaiting')}
        />
      </section>
      <section aria-label={t('reports')} className="grid gap-3">
        <h2 className="text-xl font-semibold">{t('reports')}</h2>
        <QueryView query={reports} empty={t('noReports')}>
          {(page) => (
            <ul className="grid gap-2">
              {page.items.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                >
                  <Named id={r.work} />
                  <ToneBadge
                    tone={r.result === 'pass' ? 'success' : r.result === 'fail' ? 'danger' : 'waiting'}
                  >
                    {t(`results.${r.result}`)}
                  </ToneBadge>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </section>
    </div>
  );
}

/** One criterion, three answers, one key each (P, F, N). A fail opens its reason field; nothing else moves. */
function CriterionRow({
  row,
  label,
  onChange,
  onPhoto,
}: {
  row: Row;
  label: string;
  onChange: (r: Row) => void;
  onPhoto: (ids: string[]) => void;
}) {
  const t = useTranslations('quality');
  const id = useId();
  const key = (e: KeyboardEvent) => {
    const hit = keyResult[e.key.toLowerCase()];
    if (hit && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onChange({ ...row, result: hit });
    }
  };
  return (
    <li className="grid gap-2 rounded-md border border-line bg-surface p-3">
      <span id={id} className="flex flex-wrap items-center gap-2 font-semibold">
        {label}
        {row.critical && <ToneBadge tone="danger">{t('critical')}</ToneBadge>}
      </span>
      {row.critical && <span className="text-sm text-danger-fg">{t('criticalBefore')}</span>}
      <div
        role="radiogroup"
        aria-labelledby={id}
        tabIndex={0}
        onKeyDown={key}
        className="flex w-fit flex-wrap gap-1 rounded-md border border-line-strong bg-sunken p-1"
      >
        {(['pass', 'fail', 'na'] as const).map((r: Result) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={row.result === r}
            tabIndex={-1}
            onClick={() => onChange({ ...row, result: r })}
            className={cn(
              'flex h-9 items-center gap-1 rounded-sm px-3 text-sm font-semibold hover:bg-accent-soft',
              row.result === r &&
                (r === 'pass'
                  ? 'bg-success-bg text-success-fg'
                  : r === 'fail'
                    ? 'bg-danger-bg text-danger-fg'
                    : 'bg-neutral-bg text-neutral-fg'),
            )}
          >
            {r === 'pass' && <Check aria-hidden className="size-4" />}
            {r === 'fail' && <X aria-hidden className="size-4" />}
            {t(`answers.${r}`)}
          </button>
        ))}
      </div>
      {row.result === 'fail' && (
        <div className="grid gap-2 md:grid-cols-2">
          <Field label={t('note')} required error={row.note.trim() ? undefined : { message: 'required' }}>
            <TextArea value={row.note} onChange={(e) => onChange({ ...row, note: e.target.value })} />
          </Field>
          <Field label={t('corrective')}>
            <TextArea
              value={row.corrective}
              onChange={(e) => onChange({ ...row, corrective: e.target.value })}
            />
          </Field>
          <div className="grid gap-1 md:col-span-2">
            <span className="text-sm font-semibold">{t('photo')}</span>
            <EvidencePicker
              label={t('photo')}
              purpose="qc_evidence"
              value={[]}
              onChange={() => undefined}
              onFilesChange={(f) => onPhoto(f.map((x) => x.id))}
            />
          </div>
        </div>
      )}
    </li>
  );
}

export function InspectionPage({ work }: { work: string }) {
  const t = useTranslations('quality');
  const locale = useLocale() as 'ar' | 'en';
  const toast = useToast();
  const roles = useSession().roles;
  const order = useQuery(workOrderQuery(work));
  const existing = useQuery(reportsQuery(work));
  const workVersion = useVersionOf(work, target.work);
  const inspect = useInspect(work, workVersion);
  const [template, setTemplate] = useState('');
  const [chosen, setLoaded] = useState('');
  const sheets = useSheets('qc');
  // One quality form is the usual case: it opens by itself.
  const loaded = chosen || (sheets.length === 1 ? sheets[0]!.id : '');
  const criteria = useQuery({ ...criteriaQuery(loaded), enabled: !!loaded });
  const [rows, setRows] = useState<Row[] | null>(null);
  const [method, setMethod] = useState<'remote' | 'physical'>('physical');
  const [findings, setFindings] = useState('');
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [open, setOpen] = useState(false);
  if (criteria.data && !rows)
    setRows(
      [...criteria.data.items]
        .sort((a, b) => a.position - b.position)
        .map((q) => ({ criterion: q.id, critical: q.critical, result: undefined, note: '', corrective: '' })),
    );
  const labels = new Map((criteria.data?.items ?? []).map((q) => [q.id, labelOf(q, locale)]));
  const answered = rows?.filter((r) => r.result).length ?? 0;
  const sum = rows ? summary(rows) : null;
  const evidence = [...new Set(Object.values(photos).flat())];
  const done = existing.data?.items[0];
  useUnsavedGuard(!done && !inspect.isSuccess && (answered > 0 || !!findings));
  return (
    <QueryView query={order} empty={t('noWaiting')}>
      {(w) => (
        <div className="grid gap-6">
          <RecordHeader
            reference={w.ref}
            subject={w.job}
            status={<StatusBadge entity="work_order" state={w.state} />}
            at={w.updated_at}
          />
          {done && (
            <p role="status" className="rounded-md bg-accent-soft p-3 font-semibold">
              {t('existing')}:{' '}
              <ToneBadge tone={done.result === 'pass' ? 'success' : 'danger'}>
                {t(`results.${done.result}`)}
              </ToneBadge>
            </p>
          )}
          <Section title={t('work')}>
            <Facts
              items={[
                { label: t('scope'), value: w.scope },
                ...(w.failed_qc ? [{ label: t('followsFailed'), value: <Named id={w.failed_qc} /> }] : []),
              ]}
            />
          </Section>
          {done && <ReportPanel report={done} roles={roles} />}
          {done && <FilledForm submission={done.form} title={t('checked')} />}
          {!done && w.state !== 'completed' && (
            <p role="status" className="rounded-md bg-accent-soft p-4 font-semibold">
              {t('notFinished')}
            </p>
          )}
          {!done && w.state === 'completed' && roles.includes('QC') && (
            <>
              {!rows && (
                <Section title={t('template')}>
                  <p className="text-sm text-muted">{t('templateHelp')}</p>
                  <div className="flex flex-wrap items-end gap-3">
                    <Field label={t('template')} required>
                      <RecordPicker kind="form" value={template} onChange={setTemplate} />
                    </Field>
                    <Button disabled={!template.trim()} onClick={() => setLoaded(template.trim())}>
                      {t('load')}
                    </Button>
                  </div>
                  {criteria.data && criteria.data.items.length === 0 && (
                    <p className="text-muted">{t('noCriteria')}</p>
                  )}
                </Section>
              )}
              {rows && sum && (
                <>
                  <Section title={t('check')}>
                    <p className="text-sm text-muted">{t('keys')}</p>
                    <progress
                      value={answered}
                      max={rows.length}
                      className="h-1.5 w-full"
                      aria-label={t('answered', { done: answered, total: rows.length })}
                    />
                    <ul className="grid gap-3">
                      {rows.map((r, i) => (
                        <CriterionRow
                          key={r.criterion}
                          row={r}
                          label={labels.get(r.criterion) ?? r.criterion}
                          onChange={(n) => setRows(rows.map((x, j) => (j === i ? n : x)))}
                          onPhoto={(ids) => setPhotos({ ...photos, [r.criterion]: ids })}
                        />
                      ))}
                    </ul>
                  </Section>
                  <Section title={t('summary')}>
                    <p role="status">{t('summaryCounts', { pass: sum.pass, fail: sum.fail, na: sum.na })}</p>
                    {sum.criticalFailed && (
                      <p role="alert" className="rounded-md bg-danger-bg p-3 text-danger-fg">
                        {t('criticalFailed')}
                      </p>
                    )}
                    <ul className="grid gap-1 text-sm">
                      {sum.fails.map((f) => (
                        <li key={f.criterion}>
                          {labels.get(f.criterion) ?? f.criterion}: {f.note || t('noteNeeded')}
                        </li>
                      ))}
                    </ul>
                    <Field label={t('method')} required>
                      <Select
                        bare
                        value={method}
                        onChange={(m) => setMethod(m as 'remote')}
                        options={(['physical', 'remote'] as const).map((m) => ({
                          value: m,
                          label: t(`methods.${m}`),
                        }))}
                      />
                    </Field>
                    <Field label={t('findings')}>
                      <TextArea value={findings} onChange={(e) => setFindings(e.target.value)} />
                    </Field>
                    <div>
                      <Button variant="primary" disabled={!canSend(rows)} onClick={() => setOpen(true)}>
                        {t('send')}
                      </Button>
                    </div>
                    {!canSend(rows) && rows.some((r) => r.result === 'fail' && !r.note.trim()) && (
                      <p className="text-sm text-danger-fg">{t('noteNeeded')}</p>
                    )}
                  </Section>
                </>
              )}
              {open && rows && (
                <Decision
                  open
                  onOpenChange={setOpen}
                  title={t('sendTitle')}
                  facts={[
                    { label: t('work'), value: <Ref>{w.ref}</Ref> },
                    {
                      label: t('result'),
                      value: t('summaryCounts', { pass: sum!.pass, fail: sum!.fail, na: sum!.na }),
                    },
                    { label: 'v', value: w.version },
                  ]}
                  confirm={t('send')}
                  command={inspect}
                  input={() => ({
                    template: loaded,
                    method,
                    items: toChecks(rows),
                    findings: findings.trim(),
                    evidence,
                  })}
                  blocker={({ code }) =>
                    code === 'reviewer_is_repairer' ? t('sameRepairer') : <Word code={code} />
                  }
                  onDone={() => toast(t('sent'))}
                >
                  <p className="text-sm text-muted">{t('sendHelp')}</p>
                  {sum!.criticalFailed && <p className="text-sm text-danger-fg">{t('criticalFailed')}</p>}
                </Decision>
              )}
            </>
          )}
        </div>
      )}
    </QueryView>
  );
}
