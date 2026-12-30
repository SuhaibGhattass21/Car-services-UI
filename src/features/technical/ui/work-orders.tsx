'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { useWord } from '@/shared/i18n/word';
import { About, Named, useNames } from '@/shared/names/named';
import { PartnerPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextArea } from '@/shared/ui/controls';
import { Age, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type WorkOrder,
  qualityResultQuery,
  requestItemsFor,
  specificationQuery,
  useAssign,
  useCreateWorkOrder,
  useTransition,
  workOrderQuery,
  workOrdersQuery,
} from '../api';
import { type Step, canCancel, mayDo, mayReadFeedback, mayWriteFeedback, nextStep, pickSpec } from '../rules';

const states = ['pending', 'authorized', 'in_progress', 'completed', 'cancelled'] as const;

const columns = (t: ReturnType<typeof useTranslations<'work'>>, car: string): Column<WorkOrder>[] => [
  { id: 'ref', header: t('reference'), cell: (w) => <Ref>{w.ref}</Ref> },
  { id: 'car', header: car, cell: (w) => <About id={w.job} /> },
  { id: 'state', header: t('state'), cell: (w) => <StatusBadge entity="work_order" state={w.state} /> },
  { id: 'scope', header: t('scope'), cell: (w) => w.scope, priority: 'low' },
  { id: 'due', header: t('due'), cell: (w) => (w.due ? <Age at={w.due} /> : '—'), priority: 'low' },
];

export function WorkOrdersPage() {
  const word = useWord();
  const t = useTranslations('work');
  const s = useTranslations('states.any');
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((v) => ({ value: v, label: s(v) })) },
  ]);
  const query = useQuery(
    workOrdersQuery({ state: state.filters.state as WorkOrder['state'] | undefined }, state.key),
  );
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Queue
        query={query}
        state={state}
        columns={columns(t, word('vehicle'))}
        rowHref={(w) => `/work-orders/${w.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}

function StepDialog({
  order,
  step,
  onClose,
}: {
  order: WorkOrder;
  step: Step | 'cancel';
  onClose: () => void;
}) {
  const t = useTranslations('work');
  const toast = useToast();
  const transition = useTransition(order);
  const [evidence, setEvidence] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const cancel = step === 'cancel';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={cancel ? t('cancelTitle') : t(`stepTitle.${step}`)}
      facts={[
        { label: t('reference'), value: <Ref>{order.ref}</Ref> },
        { label: t('scope'), value: order.scope },
        { label: 'v', value: order.version },
      ]}
      confirm={cancel ? t('cancel') : t(`steps.${step}`)}
      danger={cancel}
      reason={cancel ? { label: t('reason'), required: true } : undefined}
      command={transition}
      input={(reason) => ({
        event: step,
        ...(step === 'complete' && evidence.length ? { evidence } : {}),
        ...(cancel ? { reason } : {}),
      })}
      ready={!busy}
      onDone={() => toast(t(`done.${step}`))}
    >
      {!cancel && <p className="text-sm text-muted">{t(`stepHelp.${step}`)}</p>}
      {step === 'complete' && (
        <EvidencePicker
          label={t('evidence')}
          purpose="work_completion"
          target={order.id}
          value={evidence}
          onChange={setEvidence}
          onBusyChange={setBusy}
        />
      )}
    </Decision>
  );
}

function Assign({ order, onClose }: { order: WorkOrder; onClose: () => void }) {
  const t = useTranslations('work');
  const toast = useToast();
  const assign = useAssign(order);
  const [workshop, setWorkshop] = useState<string | null>(null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('assignTitle')}
      facts={[
        { label: t('workshop'), value: order.workshop ? <Named id={order.workshop} /> : t('noWorkshop') },
        { label: 'v', value: order.version },
      ]}
      confirm={order.workshop ? t('reassign') : t('assign')}
      reason={{ label: t('reason'), required: !!order.workshop }}
      command={assign}
      input={(reason) => ({ workshop: workshop!, ...(reason ? { reason } : {}) })}
      ready={!!workshop}
      onDone={() => toast(t('assigned'))}
    >
      <p className="text-sm text-muted">{t('assignHelp')}</p>
      <Field label={t('newWorkshop')} required>
        <PartnerPicker value={workshop} onChange={setWorkshop} />
      </Field>
    </Decision>
  );
}

function Specification({ id }: { id: string }) {
  const t = useTranslations('work');
  const word = useWord();
  const query = useQuery(specificationQuery(id));
  return (
    <Section title={t('specification')}>
      <p className="text-sm text-muted">{t('specNote')}</p>
      <QueryView query={query} empty={t('noSpec')}>
        {(page) => (
          <ul className="grid gap-2">
            {page.items.map(pickSpec).map((l) => (
              <li key={l.id} className="grid gap-0.5 rounded-md border border-line bg-surface p-3">
                <span className="font-semibold">{l.description}</span>
                <span className="text-sm text-muted">
                  {t('qty')}: {l.qty} {l.unit}
                  {l.brand ? ` · ${t('brand')}: ${l.brand}` : ''}
                  {l.condition ? ` · ${t('condition')}: ${word(l.condition)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </Section>
  );
}

const resultTone = { draft: 'waiting', pass: 'success', fail: 'danger', conditional: 'waiting' } as const;

/** What quality control found, for the people who did the work. Until there is a check, one line says it is next. */
function Quality({ id }: { id: string }) {
  const t = useTranslations('work');
  const may = useSession().roles.some((r) => ['Ops', 'Workshop', 'Technical'].includes(r));
  const query = useQuery({ ...qualityResultQuery(id), enabled: may });
  const latest = query.data?.items[0];
  if (!latest)
    return (
      <p role="status" className="rounded-md bg-accent-soft p-3 font-semibold">
        {t('qualityNext')}
      </p>
    );
  return (
    <Section
      title={t('quality')}
      action={<ToneBadge tone={resultTone[latest.result]}>{t(`results.${latest.result}`)}</ToneBadge>}
    >
      {latest.findings && <p>{latest.findings}</p>}
      {latest.critical && (
        <p role="note" className="rounded-md bg-danger-bg p-3 text-danger-fg">
          {t('qualityCritical')}
        </p>
      )}
    </Section>
  );
}

export function WorkOrderPage({ id }: { id: string }) {
  const t = useTranslations('work');
  const roles = useSession().roles;
  const query = useQuery(workOrderQuery(id));
  const [dialog, setDialog] = useState<'step' | 'cancel' | 'assign' | null>(null);
  return (
    <QueryView query={query} empty={t('empty')}>
      {(w) => {
        const step = nextStep(w.state);
        const ops = roles.includes('Ops');
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={w.ref}
              subject={w.job}
              status={<StatusBadge entity="work_order" state={w.state} />}
              at={w.updated_at}
              primary={
                mayDo(step, roles) && step ? (
                  <Button variant="primary" onClick={() => setDialog('step')}>
                    {t(`steps.${step}`)}
                  </Button>
                ) : undefined
              }
              actions={[
                ...(ops && (w.state === 'pending' || w.state === 'authorized')
                  ? [
                      {
                        id: 'assign',
                        label: w.workshop ? t('reassign') : t('assign'),
                        onSelect: () => setDialog('assign'),
                      },
                    ]
                  : []),
                ...((ops || roles.includes('Technical')) && canCancel(w.state)
                  ? [{ id: 'cancel', label: t('cancel'), onSelect: () => setDialog('cancel'), danger: true }]
                  : []),
              ]}
            />
            {w.state === 'completed' && <Quality id={w.id} />}
            <Section title={t('title')}>
              <Facts
                items={[
                  { label: t('scope'), value: w.scope },
                  {
                    label: t('workshop'),
                    value: w.workshop ? (
                      <Named id={w.workshop} />
                    ) : (
                      <span className="text-muted">{t('noWorkshop')}</span>
                    ),
                  },
                  ...(w.due ? [{ label: t('due'), value: <Age at={w.due} /> }] : []),
                  { label: t('job'), value: <Named id={w.job} /> },
                  ...(w.correction_of
                    ? [{ label: t('correctionOf'), value: <Named id={w.correction_of} /> }]
                    : []),
                  ...(w.failed_qc ? [{ label: t('failedQc'), value: <Named id={w.failed_qc} /> }] : []),
                  ...(w.notes ? [{ label: t('notes'), value: w.notes }] : []),
                ]}
              />
            </Section>
            <Specification id={w.id} />
            {(mayReadFeedback(roles) || mayWriteFeedback(roles)) && (
              <p>
                <Button asChild size="sm">
                  <Link href={`/work-orders/${w.id}/feedback` as Route}>{t('feedback')}</Link>
                </Button>
              </p>
            )}
            {dialog === 'step' && step && (
              <StepDialog order={w} step={step} onClose={() => setDialog(null)} />
            )}
            {dialog === 'cancel' && <StepDialog order={w} step="cancel" onClose={() => setDialog(null)} />}
            {dialog === 'assign' && <Assign order={w} onClose={() => setDialog(null)} />}
          </div>
        );
      }}
    </QueryView>
  );
}

function Create({ job, request, onClose }: { job: string; request: string; onClose: () => void }) {
  const t = useTranslations('work');
  const toast = useToast();
  const jobVersion = useVersionOf(job, target.job);
  const create = useCreateWorkOrder(job, jobVersion);
  const items = useQuery(requestItemsFor(request));
  const nameOf = useNames((items.data?.items ?? []).map((i) => i.service));
  const [item, setItem] = useState('');
  const [scope, setScope] = useState('');
  const [workshop, setWorkshop] = useState<string | null>(null);
  const [due, setDue] = useState<string | null>(null);
  const list = items.data?.items ?? [];
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('createTitle')}
      facts={[{ label: t('job'), value: <Named id={job} /> }]}
      confirm={t('create')}
      command={create}
      input={() => ({
        item,
        scope: scope.trim(),
        ...(workshop ? { workshop } : {}),
        ...(due ? { due } : {}),
      })}
      ready={!!item && !!scope.trim()}
      onDone={() => toast(t('created'))}
    >
      <Field label={t('item')} required hint={list.length ? undefined : t('noItems')}>
        <Select
          value={item}
          onChange={setItem}
          options={list.map((i) => ({ value: i.id, label: i.detail ?? nameOf(i.service) }))}
        />
      </Field>
      <Field label={t('scope')} required>
        <TextArea value={scope} onChange={(e) => setScope(e.target.value)} />
      </Field>
      <Field label={t('workshop')}>
        <PartnerPicker value={workshop} onChange={setWorkshop} />
      </Field>
      <Field label={t('due')}>
        <DateTimeInput value={due} onChange={setDue} />
      </Field>
    </Decision>
  );
}

/** The job's tab: its work orders, and a way to add one (Operations). */
export function JobWork({ job, request }: { job: string; request: string }) {
  const t = useTranslations('work');
  const roles = useSession().roles;
  const query = useQuery(workOrdersQuery({ job }));
  const [open, setOpen] = useState(false);
  return (
    <Section
      title={t('list')}
      action={
        roles.includes('Ops') ? (
          <Button size="sm" variant="primary" onClick={() => setOpen(true)}>
            {t('create')}
          </Button>
        ) : undefined
      }
    >
      <QueryView query={query} empty={t('none')}>
        {(page) => (
          <ul className="grid gap-2">
            {page.items.map((w) => (
              <li
                key={w.id}
                className="openable flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
              >
                <Link
                  href={`/work-orders/${w.id}` as Route}
                  className="grid font-semibold after:absolute after:inset-0 after:content-['']"
                >
                  <Ref>{w.ref}</Ref>
                  <span className="text-sm font-normal text-muted">{w.scope}</span>
                </Link>
                <StatusBadge entity="work_order" state={w.state} />
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {open && <Create job={job} request={request} onClose={() => setOpen(false)} />}
    </Section>
  );
}
