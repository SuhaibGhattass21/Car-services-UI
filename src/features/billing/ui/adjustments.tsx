'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { VotePanel } from '@/shared/approvals/vote-panel';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { Word } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { MoneyInput, Select, TextInput } from '@/shared/ui/controls';
import { Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Adjustment,
  adjustmentQuery,
  adjustmentsQuery,
  invoiceQuery,
  paymentOneQuery,
  useApplyAdjustment,
  useRequestAdjustment,
} from '../api';
import {
  againstOne,
  mayApplyAdjustment,
  mayRequestAdjustment,
  needsDestination,
  resultUnknown,
} from '../rules';

const states = ['requested', 'approved', 'paid', 'applied', 'rejected'] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Request({ onClose }: { onClose: () => void }) {
  const t = useTranslations('invoices.adjust');
  const toast = useToast();
  const request = useRequestAdjustment();
  const [v, setV] = useState({
    kind: 'refund' as Adjustment['kind'],
    against: 'payment' as 'payment' | 'invoice',
    id: '',
    reason: '',
    destination: '',
  });
  const [amount, setAmount] = useState<number | null>(null);
  const target = v.against === 'payment' ? { payment: v.id.trim() } : { invoice: v.id.trim() };
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('newTitle')}
      facts={[]}
      confirm={t('new')}
      command={request}
      input={() => ({
        kind: v.kind,
        ...target,
        amount: amount!,
        reason: v.reason.trim(),
        ...(needsDestination(v.kind) && v.destination.trim() ? { destination: v.destination.trim() } : {}),
      })}
      ready={
        againstOne(target) &&
        uuid.test(v.id.trim()) &&
        amount !== null &&
        amount > 0 &&
        !!v.reason.trim() &&
        (!needsDestination(v.kind) || !!v.destination.trim())
      }
      onDone={() => toast(t('requested_done'))}
    >
      <p className="text-sm text-muted">{t('needsApproval')}</p>
      <Field label={t('kind')} required>
        <Select
          bare
          value={v.kind}
          onChange={(k) => setV({ ...v, kind: k as Adjustment['kind'] })}
          options={(['refund', 'credit', 'debit'] as const).map((k) => ({
            value: k,
            label: t(`kinds.${k}`),
          }))}
        />
      </Field>
      <Field label={t('against')} required>
        <Select
          bare
          value={v.against}
          onChange={(a) => setV({ ...v, against: a as 'payment' | 'invoice' })}
          options={[
            { value: 'payment', label: t('payment') },
            { value: 'invoice', label: t('invoice') },
          ]}
        />
      </Field>
      <Field label={t(v.against)} required>
        <RecordPicker kind={v.against} value={v.id} onChange={(id) => setV({ ...v, id })} />
      </Field>
      <Field label={t('amount')} required>
        <MoneyInput value={amount} onChange={setAmount} />
      </Field>
      <Field label={t('reason')} required>
        <TextInput value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
      </Field>
      {needsDestination(v.kind) && (
        <Field label={t('destination')} hint={t('destinationHelp')} required>
          <TextInput value={v.destination} onChange={(e) => setV({ ...v, destination: e.target.value })} />
        </Field>
      )}
    </Decision>
  );
}

export function AdjustmentsPage() {
  const t = useTranslations('invoices.adjust');
  const roles = useSession().roles;
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((s) => ({ value: s, label: t(`states.${s}`) })) },
  ]);
  const query = useQuery(adjustmentsQuery(state.filters.state as Adjustment['state'] | undefined, state.key));
  const [adding, setAdding] = useState(false);
  const columns: Column<Adjustment>[] = [
    { id: 'kind', header: t('kind'), cell: (a) => t(`kinds.${a.kind}`) },
    { id: 'amount', header: t('amount'), cell: (a) => <Money minor={a.amount} /> },
    {
      id: 'state',
      header: t('state'),
      cell: (a) => (
        <ToneBadge tone={a.state === 'rejected' ? 'danger' : a.state === 'requested' ? 'waiting' : 'success'}>
          {t(`states.${a.state}`)}
        </ToneBadge>
      ),
    },
    { id: 'reason', header: t('reason'), cell: (a) => a.reason, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayRequestAdjustment(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('new')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(a) => `/finance/adjustments/${a.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Request onClose={() => setAdding(false)} />}
    </div>
  );
}

function Original({ a }: { a: Adjustment }) {
  const t = useTranslations('invoices.adjust');
  const payment = useQuery({ ...paymentOneQuery(a.payment ?? ''), enabled: !!a.payment });
  const invoice = useQuery({ ...invoiceQuery(a.invoice ?? ''), enabled: !!a.invoice });
  return (
    <Section title={t('original')}>
      {a.payment && (
        <QueryView query={payment} empty={t('noOriginal')}>
          {(p) => (
            <Facts
              items={[
                {
                  label: t('payment'),
                  value: p.transaction_ref ? <Ref>{p.transaction_ref}</Ref> : <Named id={p.id} />,
                },
                { label: t('method'), value: <Word code={p.method} /> },
                { label: t('payer'), value: p.payer },
                { label: t('amount'), value: <Money minor={p.amount} /> },
              ]}
            />
          )}
        </QueryView>
      )}
      {a.invoice && (
        <QueryView query={invoice} empty={t('noOriginal')}>
          {(i) => (
            <Facts
              items={[
                {
                  label: t('invoice'),
                  value: (
                    <Link className="underline" href={`/finance/invoices/${i.id}` as Route}>
                      <Ref>{i.ref}</Ref>
                    </Link>
                  ),
                },
                { label: t('version', { n: i.revision }), value: i.revision },
                ...(i.taxes ? [{ label: t('tax'), value: <Money minor={i.taxes} /> }] : []),
                { label: t('total'), value: <Money minor={i.total} /> },
              ]}
            />
          )}
        </QueryView>
      )}
    </Section>
  );
}

export function AdjustmentPage({ id }: { id: string }) {
  const t = useTranslations('invoices.adjust');
  const query = useQuery(adjustmentQuery(id));
  return (
    <QueryView query={query} empty={t('empty')}>
      {(a) => <AdjustmentView a={a} />}
    </QueryView>
  );
}

function AdjustmentView({ a }: { a: Adjustment }) {
  const t = useTranslations('invoices.adjust');
  const toast = useToast();
  const roles = useSession().roles;
  const apply = useApplyAdjustment(a);
  const [open, setOpen] = useState(false);
  const [proof, setProof] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const unknown = apply.isError && apply.error instanceof ApiProblem && resultUnknown(apply.error.status);
  const facts = [
    { label: t('kind'), value: t(`kinds.${a.kind}`) },
    { label: t('amount'), value: <Money minor={a.amount} /> },
    { label: t('reason'), value: a.reason },
    { label: 'v', value: a.version },
  ];
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={t(`kinds.${a.kind}`)}
        status={
          <ToneBadge
            tone={a.state === 'rejected' ? 'danger' : a.state === 'requested' ? 'waiting' : 'success'}
          >
            {t(`states.${a.state}`)}
          </ToneBadge>
        }
        at={a.updated_at}
        primary={
          mayApplyAdjustment(roles, a.state) && !unknown && !apply.isSuccess ? (
            <Button variant="primary" onClick={() => setOpen(true)}>
              {t('apply')}
            </Button>
          ) : undefined
        }
      />
      {unknown && (
        <p role="status" className="rounded-md bg-waiting-bg p-3 font-semibold text-waiting-fg">
          {t('beingChecked')}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Original a={a} />
        <Section title={t('correction')}>
          <Facts
            items={[
              { label: t('kind'), value: t(`kinds.${a.kind}`) },
              { label: t('amount'), value: <Money minor={a.amount} /> },
              { label: t('reason'), value: a.reason },
              ...(a.destination ? [{ label: t('destination'), value: a.destination }] : []),
            ]}
          />
        </Section>
      </div>
      {a.state === 'requested' && (
        <Section title={t('pending')}>
          <p className="text-sm text-muted">{t('needsApproval')}</p>
          <VotePanel
            on={{ target_type: 'adjustment', target: a.id, revision: a.version, action: a.kind }}
            facts={[{ label: t('amount'), value: <Money minor={a.amount} /> }]}
          />
        </Section>
      )}
      {open && !unknown && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('applyTitle')}
          facts={facts}
          confirm={t('apply')}
          danger
          command={apply}
          input={() => ({ ...(proof[0] ? { proof: proof[0] } : {}) })}
          ready={!busy}
          onDone={() => toast(t('applied_done'))}
        >
          <p className="text-sm text-muted">{t('applyHelp')}</p>
          <div className="grid gap-1">
            <span className="text-sm font-semibold">{t('proof')}</span>
            <EvidencePicker
              label={t('proof')}
              purpose="adjustment_proof"
              target={a.id}
              value={proof}
              onChange={setProof}
              onBusyChange={setBusy}
            />
          </div>
        </Decision>
      )}
    </div>
  );
}
