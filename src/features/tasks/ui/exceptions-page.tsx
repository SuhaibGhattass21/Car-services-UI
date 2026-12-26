'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { useWord } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import type { RecordKind } from '@/shared/pickers/api';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { Button } from '@/shared/ui/button';
import { Combobox, DecimalInput, TextArea, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { applyProblem, useZodForm } from '@/shared/ui/form';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type ExceptionRecord, exceptionsQuery, useApplyException, useCreateException } from '../api';
import { approvalsQuery } from '@/shared/approvals/api';
import { agreed, seatsFor } from '@/shared/approvals/seats';
import { Tabs } from './approvals-page';
import { VotePanel } from '@/shared/approvals/vote-panel';

const schema = z.object({
  target_type: z.string().trim().min(1, 'required'),
  target: z.string().trim().min(1, 'required'),
  revision: z.string().regex(/^\d+$/, 'required'),
  action: z.string().trim().min(1, 'required'),
  reason: z.string().trim().min(1, 'required'),
  evidence: z.array(z.string()),
});

/** What an exception is usually about, and the list that finds it. Any other code can still be typed. */
const kinds: Record<string, RecordKind> = {
  job: 'job',
  request: 'request',
  work_order: 'work',
  invoice: 'invoice',
  payment: 'payment',
  support_case: 'case',
  vehicle: 'vehicle',
};
const actions = [
  'reopen',
  'refund',
  'credit',
  'discount',
  'release_unpaid',
  'write_off',
  'price_below_policy',
];

function NewException() {
  const t = useTranslations('approvals');
  const toast = useToast();
  const create = useCreateException();
  const [busy, setBusy] = useState(false);
  const form = useZodForm(schema, {
    target_type: '',
    target: '',
    revision: '',
    action: '',
    reason: '',
    evidence: [],
  });
  const e = form.formState.errors;
  const word = useWord();
  const type = useWatch({ control: form.control, name: 'target_type' });
  return (
    <Section title={t('excNew')}>
      <form
        noValidate
        className="grid gap-4 md:grid-cols-2"
        onSubmit={form.handleSubmit((v) =>
          create.mutate(
            {
              target_type: v.target_type,
              target: v.target,
              revision: Number(v.revision),
              action: v.action,
              reason: v.reason,
              ...(v.evidence[0] ? { evidence: v.evidence[0] } : {}),
            },
            {
              onSuccess: () => {
                toast(t('excSent'));
                form.reset();
              },
              onError: (p) => applyProblem(form, p),
            },
          ),
        )}
      >
        <Field label={t('excTarget')} required error={e.target_type}>
          <Controller
            control={form.control}
            name="target_type"
            render={({ field }) => (
              <Combobox
                free
                {...field}
                onChange={(v) => field.onChange(v ?? '')}
                options={Object.keys(kinds).map((k) => ({ value: k, label: word(k) }))}
              />
            )}
          />
        </Field>
        <Field label={t('excTargetId')} required error={e.target}>
          {kinds[type] ? (
            <Controller
              control={form.control}
              name="target"
              render={({ field }) => (
                <RecordPicker key={type} kind={kinds[type]!} value={field.value} onChange={field.onChange} />
              )}
            />
          ) : (
            <TextInput {...form.register('target')} dir="ltr" />
          )}
        </Field>
        <Field label={t('excRevision')} required error={e.revision}>
          <Controller
            control={form.control}
            name="revision"
            render={({ field }) => <DecimalInput {...field} />}
          />
        </Field>
        <Field label={t('excAction')} required error={e.action}>
          <Controller
            control={form.control}
            name="action"
            render={({ field }) => (
              <Combobox
                free
                {...field}
                onChange={(v) => field.onChange(v ?? '')}
                options={actions.map((a) => ({ value: a, label: word(a) }))}
              />
            )}
          />
        </Field>
        <div className="md:col-span-2">
          <Field label={t('excReason')} required error={e.reason}>
            <TextArea {...form.register('reason')} />
          </Field>
        </div>
        <div className="grid gap-2 md:col-span-2">
          <span className="text-sm font-semibold">{t('excEvidence')}</span>
          <Controller
            control={form.control}
            name="evidence"
            render={({ field }) => (
              <EvidencePicker
                label={t('excEvidence')}
                purpose="exception"
                value={field.value}
                onChange={field.onChange}
                onBusyChange={setBusy}
              />
            )}
          />
        </div>
        <div>
          <Button type="submit" variant="primary" busy={create.isPending} disabled={busy}>
            {t('excSend')}
          </Button>
        </div>
      </form>
    </Section>
  );
}

const tone = { pending: 'waiting', approved: 'success', rejected: 'danger', applied: 'success' } as const;

/** Apply is offered once, and only when both seats approved this revision. */
function Apply({ record }: { record: ExceptionRecord }) {
  const t = useTranslations('approvals');
  const word = useWord();
  const toast = useToast();
  const apply = useApplyException(record);
  const votes = useQuery(approvalsQuery());
  const [open, setOpen] = useState(false);
  const seats = seatsFor(votes.data?.items ?? [], {
    target_type: 'exception_record',
    target: record.id,
    revision: record.revision,
    action: record.action,
  });
  if (record.state !== 'approved' || !votes.data || !agreed(seats)) return null;
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        {t('apply')}
      </Button>
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('applyTitle')}
          facts={[
            { label: t('target'), value: <Named id={record.target} /> },
            { label: t('action'), value: word(record.action) },
            { label: t('excRevision'), value: record.revision },
          ]}
          confirm={t('apply')}
          command={apply}
          input={() => undefined}
          onDone={() => toast(t('applied'))}
        />
      )}
    </>
  );
}

export function ExceptionsPage() {
  const t = useTranslations('approvals');
  const word = useWord();
  const query = useQuery(exceptionsQuery());
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Tabs />
      <NewException />
      <section aria-label={t('excTitle')} className="grid gap-3">
        <h2 className="text-xl font-semibold">{t('excTitle')}</h2>
        <QueryView query={query} empty={t('excEmpty')}>
          {(page) => (
            <ul className="grid gap-3">
              {page.items.map((r) => (
                <li key={r.id} className="grid gap-3 rounded-md border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="grid gap-1">
                      <span className="flex flex-wrap items-center gap-3 text-lg font-semibold">
                        {word(r.action)}
                        <ToneBadge tone={tone[r.state]}>{t(`state.${r.state}`)}</ToneBadge>
                      </span>
                      <span className="flex flex-wrap items-center gap-2 text-sm text-muted">
                        {word(r.target_type)} <Named id={r.target} className="text-ink" /> ·{' '}
                        {t('revision', { n: r.revision })}
                      </span>
                      <span className="text-sm">{r.reason}</span>
                    </div>
                    <Apply record={r} />
                  </div>
                  {r.state === 'pending' && (
                    <VotePanel
                      on={{
                        target_type: 'exception_record',
                        target: r.id,
                        revision: r.revision,
                        action: r.action,
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </section>
    </div>
  );
}
