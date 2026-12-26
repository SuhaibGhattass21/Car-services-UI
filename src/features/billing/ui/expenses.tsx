'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import type { Locale } from '@/shared/i18n/config';
import { formatDate } from '@/shared/lib/time';
import { Named } from '@/shared/names/named';
import { LookupPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateInput, MoneyInput, Segmented, TextInput } from '@/shared/ui/controls';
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
  type Expense,
  expenseQuery,
  expensesQuery,
  useAddExpense,
  useApproveExpense,
  useDisputeExpense,
  useVoidExpense,
} from '../api';
import {
  type CostScope,
  duplicateDocument,
  mayAddExpense,
  mayApproveExpense,
  mayDisputeExpense,
  mayVoidExpense,
  provisionalExpense,
  scopeOk,
} from '../rules';

const states = ['draft', 'approved', 'disputed', 'void'] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tone = { draft: 'waiting', approved: 'success', disputed: 'danger', void: 'neutral' } as const;

function Add({ existing, onClose }: { existing: Expense[]; onClose: () => void }) {
  const t = useTranslations('invoices.expenses');
  const toast = useToast();
  const add = useAddExpense();
  const [scope, setScope] = useState<CostScope | null>(null);
  const [job, setJob] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [v, setV] = useState({ payee: '', document: '' });
  const [amount, setAmount] = useState<number | null>(null);
  const [incurred, setIncurred] = useState('');
  const [due, setDue] = useState('');
  const [files, setFiles] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const same = duplicateDocument(existing, v.document);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('newTitle')}
      facts={[]}
      confirm={t('new')}
      command={add}
      input={() => ({
        payee: v.payee.trim(),
        category: category!,
        amount: amount!,
        incurred,
        ...(scope === 'job' ? { job: job.trim() } : {}),
        ...(due ? { due } : {}),
        ...(v.document.trim() ? { document: v.document.trim() } : {}),
        ...(files[0] ? { evidence: files[0] } : {}),
      })}
      ready={
        !!scope &&
        scopeOk(scope, scope === 'job' ? { job: uuid.test(job.trim()) ? job : undefined } : {}) &&
        !!v.payee.trim() &&
        !!category &&
        amount !== null &&
        amount > 0 &&
        !!incurred &&
        !busy
      }
      onDone={() => toast(t('added'))}
    >
      <p className="text-sm text-muted">{t('scopeFirst')}</p>
      <Segmented
        label={t('scope')}
        value={scope ?? ''}
        onChange={(s) => setScope(s as CostScope)}
        disabled={!!scope}
        options={(['job', 'company'] as const).map((s) => ({ value: s, label: t(`scopes.${s}`) }))}
      />
      {scope === 'company' && (
        <p role="note" className="text-sm">
          {t('companyNote')}
        </p>
      )}
      {scope === 'job' && (
        <Field label={t('job')} hint={t('jobHelp')} required>
          <RecordPicker kind="job" value={job} onChange={setJob} />
        </Field>
      )}
      {scope && (
        <>
          <Field label={t('payee')} required>
            <TextInput value={v.payee} onChange={(e) => setV({ ...v, payee: e.target.value })} />
          </Field>
          <Field label={t('category')} required>
            <LookupPicker family="expense_category" value={category} onChange={setCategory} />
          </Field>
          <Field label={t('amount')} required>
            <MoneyInput value={amount} onChange={setAmount} />
          </Field>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t('incurred')} required>
              <DateInput value={incurred} onChange={setIncurred} />
            </Field>
            <Field label={t('due')}>
              <DateInput value={due} onChange={setDue} />
            </Field>
          </div>
          <Field label={t('document')}>
            <TextInput
              dir="ltr"
              value={v.document}
              onChange={(e) => setV({ ...v, document: e.target.value })}
            />
          </Field>
          {same.length > 0 && (
            <p role="alert" className="rounded-md bg-waiting-bg p-3 text-sm text-waiting-fg">
              {t('duplicate', { payees: same.map((e) => e.payee).join(', ') })}
            </p>
          )}
          <div className="grid gap-1">
            <span className="text-sm font-semibold">{t('evidence')}</span>
            <EvidencePicker
              label={t('evidence')}
              purpose="expense_document"
              value={files}
              onChange={setFiles}
              onBusyChange={setBusy}
            />
          </div>
        </>
      )}
    </Decision>
  );
}

export function ExpensesPage() {
  const t = useTranslations('invoices.expenses');
  const roles = useSession().roles;
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((s) => ({ value: s, label: t(`states.${s}`) })) },
  ]);
  const query = useQuery(expensesQuery(state.filters.state as Expense['state'] | undefined, state.key));
  const [adding, setAdding] = useState(false);
  const columns: Column<Expense>[] = [
    { id: 'payee', header: t('payee'), cell: (e) => e.payee },
    {
      id: 'amount',
      header: t('amount'),
      cell: (e) => (
        <span className="flex items-center gap-2">
          <Money minor={e.amount} />
          {provisionalExpense(e.state) && <ToneBadge tone="waiting">{t('provisional')}</ToneBadge>}
        </span>
      ),
    },
    {
      id: 'state',
      header: t('state'),
      cell: (e) => <ToneBadge tone={tone[e.state]}>{t(`states.${e.state}`)}</ToneBadge>,
    },
    {
      id: 'scope',
      header: '',
      cell: (e) => (e.job ? t('scopes.job') : t('scopes.company')),
      priority: 'low',
    },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayAddExpense(roles) && (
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
        rowHref={(e) => `/finance/expenses/${e.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Add existing={query.data?.items ?? []} onClose={() => setAdding(false)} />}
    </div>
  );
}

export function ExpensePage({ id }: { id: string }) {
  const t = useTranslations('invoices.expenses');
  const query = useQuery(expenseQuery(id));
  return (
    <QueryView query={query} empty={t('empty')}>
      {(e) => <ExpenseView e={e} />}
    </QueryView>
  );
}

function ExpenseView({ e }: { e: Expense }) {
  const t = useTranslations('invoices.expenses');
  const locale = useLocale() as Locale;
  const toast = useToast();
  const roles = useSession().roles;
  const approve = useApproveExpense(e);
  const dispute = useDisputeExpense(e);
  const voidIt = useVoidExpense(e);
  const [acting, setActing] = useState<'approve' | 'dispute' | 'void' | null>(null);
  const facts = [
    { label: t('payee'), value: e.payee },
    { label: t('amount'), value: <Money minor={e.amount} /> },
    { label: t('scope'), value: e.job ? t('scopes.job') : t('scopes.company') },
    { label: 'v', value: e.version },
  ];
  const done = () => setActing(null);
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={e.payee}
        status={
          <>
            <ToneBadge tone={tone[e.state]}>{t(`states.${e.state}`)}</ToneBadge>
            {provisionalExpense(e.state) && <ToneBadge tone="waiting">{t('provisional')}</ToneBadge>}
          </>
        }
        at={e.updated_at}
        primary={
          mayApproveExpense(roles, e.state) ? (
            <Button variant="primary" onClick={() => setActing('approve')}>
              {t('approve')}
            </Button>
          ) : undefined
        }
        actions={[
          ...(mayDisputeExpense(roles, e.state)
            ? [{ id: 'dispute', label: t('dispute'), onSelect: () => setActing('dispute') }]
            : []),
          ...(mayVoidExpense(roles, e.state)
            ? [{ id: 'void', label: t('void'), onSelect: () => setActing('void'), danger: true }]
            : []),
        ]}
      />
      <Section title={t('title')}>
        <Facts
          items={[
            { label: t('amount'), value: <Money minor={e.amount} /> },
            {
              label: t('scope'),
              value: e.job ? (
                <Link className="underline" href={`/jobs/${e.job}` as Route}>
                  <Named id={e.job} />
                </Link>
              ) : (
                t('scopes.company')
              ),
            },
            { label: t('incurred'), value: formatDate(e.incurred, locale) },
            ...(e.due ? [{ label: t('due'), value: formatDate(e.due, locale) }] : []),
            ...(e.document ? [{ label: t('document'), value: <Ref>{e.document}</Ref> }] : []),
          ]}
        />
        {!e.job && <p className="text-sm text-muted">{t('companyNote')}</p>}
      </Section>
      {acting === 'approve' && (
        <Decision
          open
          onOpenChange={(o) => !o && done()}
          title={t('approveTitle')}
          facts={facts}
          confirm={t('approve')}
          command={approve}
          input={() => undefined}
          onDone={() => toast(t('approved'))}
        >
          <p className="text-sm text-muted">{t('approveHelp')}</p>
        </Decision>
      )}
      {acting === 'dispute' && (
        <Decision
          open
          onOpenChange={(o) => !o && done()}
          title={t('disputeTitle')}
          facts={facts}
          confirm={t('dispute')}
          reason={{ label: t('reason'), required: true }}
          command={dispute}
          input={(reason) => ({ reason })}
          onDone={() => toast(t('disputed'))}
        />
      )}
      {acting === 'void' && (
        <Decision
          open
          onOpenChange={(o) => !o && done()}
          title={t('voidTitle')}
          facts={facts}
          confirm={t('void')}
          danger
          reason={{ label: t('reason'), required: true }}
          command={voidIt}
          input={(reason) => ({ reason })}
          onDone={() => toast(t('voided'))}
        >
          <p className="text-sm text-muted">{t('voidHelp')}</p>
        </Decision>
      )}
    </div>
  );
}
