'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { Word } from '@/shared/i18n/word';
import { PartnerPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, MoneyInput, TextInput } from '@/shared/ui/controls';
import { Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { Votes } from '@/shared/ui/votes';
import { useToast } from '@/shared/ui/toast';
import {
  type Settlement,
  approvedExpensesQuery,
  settlementQuery,
  settlementsQuery,
  terms,
  useAddSettlement,
  useApproveSettlement,
  usePaySettlement,
  useReverseSettlement,
} from '../api';
import {
  byPartner,
  matchesFrom,
  mayApproveSettlement,
  mayCreateSettlement,
  maySettlePay,
  mayReverse,
} from '../rules';

const states = ['pending', 'approved', 'paid', 'reversed'] as const;
const tone = { pending: 'waiting', approved: 'progress', paid: 'success', reversed: 'danger' } as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Create({ onClose }: { onClose: () => void }) {
  const t = useTranslations('invoices.settle');
  const toast = useToast();
  const create = useAddSettlement();
  const [provider, setProvider] = useState<string | null>(null);
  const expenses = useQuery(approvedExpensesQuery(provider ?? undefined));
  const [v, setV] = useState({ payee: '', method: '', reference: '' });
  const [amount, setAmount] = useState<number | null>(null);
  const [parts, setParts] = useState<Record<string, number | null>>({});
  const items = matchesFrom(parts);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('newTitle')}
      facts={[]}
      confirm={t('new')}
      command={create}
      input={() => ({
        payee: v.payee.trim(),
        amount: amount!,
        method: v.method.trim(),
        reference: v.reference.trim(),
        ...(provider ? { provider } : {}),
        ...(items.length ? { items } : {}),
      })}
      ready={!!v.payee.trim() && amount !== null && amount > 0 && !!v.method.trim() && !!v.reference.trim()}
      onDone={() => toast(t('created'))}
    >
      <Field label={t('provider')}>
        <PartnerPicker value={provider} onChange={setProvider} />
      </Field>
      <Field label={t('payee')} required>
        <TextInput value={v.payee} onChange={(e) => setV({ ...v, payee: e.target.value })} />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('amount')} required>
          <MoneyInput value={amount} onChange={setAmount} />
        </Field>
        <Field label={t('method')} required>
          <TextInput value={v.method} onChange={(e) => setV({ ...v, method: e.target.value })} />
        </Field>
      </div>
      <Field label={t('reference')} required>
        <TextInput
          dir="ltr"
          value={v.reference}
          onChange={(e) => setV({ ...v, reference: e.target.value })}
        />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold">{t('matches')}</legend>
        <p className="text-sm text-muted">{t('matchHelp')}</p>
        <QueryView query={expenses} empty={t('noExpenses')}>
          {(page) =>
            page.items.map((e) => (
              <div key={e.id} className="grid gap-1 rounded-md border border-line p-2 md:grid-cols-2">
                <span className="text-sm">
                  {e.payee} · <Money minor={e.amount} />
                </span>
                <Field label={`${t('partAmount')}: ${e.payee}`}>
                  <MoneyInput
                    value={parts[e.id] ?? null}
                    onChange={(n) => setParts({ ...parts, [e.id]: n })}
                  />
                </Field>
              </div>
            ))
          }
        </QueryView>
      </fieldset>
    </Decision>
  );
}

export function SettlementsPage() {
  const t = useTranslations('invoices.settle');
  const roles = useSession().roles;
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((s) => ({ value: s, label: t(`states.${s}`) })) },
  ]);
  const query = useQuery(settlementsQuery(state.filters.state as Settlement['state'] | undefined, state.key));
  const [adding, setAdding] = useState(false);
  const columns: Column<Settlement>[] = [
    { id: 'payee', header: t('payee'), cell: (s) => s.payee },
    { id: 'amount', header: t('amount'), cell: (s) => <Money minor={s.amount} /> },
    {
      id: 'state',
      header: t('state'),
      cell: (s) => <ToneBadge tone={tone[s.state]}>{t(`states.${s.state}`)}</ToneBadge>,
    },
    { id: 'ref', header: t('reference'), cell: (s) => <Ref>{s.reference}</Ref>, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayCreateSettlement(roles) && (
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
        rowHref={(s) => `/finance/settlements/${s.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      <Section title={t('byPartner')}>
        <p className="text-sm text-muted">{t('partnerNote')}</p>
        <ul className="grid gap-1 text-sm">
          {byPartner(query.data?.items ?? []).map((g) => (
            <li key={g.key}>
              {g.name}: {t('paidInParts', { n: g.rows.length })}
            </li>
          ))}
        </ul>
      </Section>
      {adding && <Create onClose={() => setAdding(false)} />}
    </div>
  );
}

export function SettlementPage({ id }: { id: string }) {
  const t = useTranslations('invoices.settle');
  const query = useQuery(settlementQuery(id));
  return (
    <QueryView query={query} empty={t('empty')}>
      {(s) => <SettlementView s={s} />}
    </QueryView>
  );
}

function SettlementView({ s }: { s: Settlement }) {
  const t = useTranslations('invoices.settle');
  const toast = useToast();
  const roles = useSession().roles;
  const approve = useApproveSettlement(s);
  const pay = usePaySettlement(s);
  const reverse = useReverseSettlement(s);
  const partnerTerms = useQuery({ ...terms(s.provider ?? ''), enabled: !!s.provider });
  const [acting, setActing] = useState<'approve' | 'pay' | 'reverse' | null>(null);
  const [paidAt, setPaidAt] = useState<string | null>(new Date().toISOString());
  const [proof, setProof] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [exception, setException] = useState('');
  const [why, setWhy] = useState('');
  const facts = [
    { label: t('payee'), value: s.payee },
    { label: t('amount'), value: <Money minor={s.amount} /> },
    { label: t('reference'), value: <Ref>{s.reference}</Ref> },
    { label: 'v', value: s.version },
  ];
  const primary = mayApproveSettlement(roles, s.state)
    ? 'approve'
    : maySettlePay(roles, s.state)
      ? 'pay'
      : null;
  const done = () => setActing(null);
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={s.payee}
        status={<ToneBadge tone={tone[s.state]}>{t(`states.${s.state}`)}</ToneBadge>}
        at={s.updated_at}
        primary={
          primary ? (
            <Button variant="primary" onClick={() => setActing(primary)}>
              {t(primary)}
            </Button>
          ) : undefined
        }
        actions={
          mayReverse(roles, s.state)
            ? [{ id: 'reverse', label: t('reverse'), onSelect: () => setActing('reverse'), danger: true }]
            : []
        }
      />
      <Section title={t('original')}>
        <Facts
          items={[
            { label: t('amount'), value: <Money minor={s.amount} /> },
            { label: t('method'), value: <Word code={s.method} /> },
            { label: t('reference'), value: <Ref>{s.reference}</Ref> },
            ...(s.paid_at ? [{ label: t('paid_at'), value: s.paid_at.slice(0, 10) }] : []),
          ]}
        />
      </Section>
      {s.provider && (
        <Section title={t('terms')}>
          <QueryView query={partnerTerms} empty={t('noTerms')}>
            {(c) => <Facts items={[{ label: t('terms'), value: c.terms ?? t('noTerms') }]} />}
          </QueryView>
        </Section>
      )}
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
      {acting === 'pay' && (
        <Decision
          open
          onOpenChange={(o) => !o && done()}
          title={t('payTitle')}
          facts={facts}
          confirm={t('pay')}
          command={pay}
          input={() => ({ proof: proof[0]!, paid_at: paidAt! })}
          ready={proof.length > 0 && !!paidAt && !busy}
          onDone={() => toast(t('paid'))}
        >
          <Field label={t('paid_at')} required>
            <DateTimeInput value={paidAt} onChange={setPaidAt} />
          </Field>
          <div className="grid gap-1">
            <span className="text-sm font-semibold">{t('proof')}</span>
            <EvidencePicker
              label={t('proof')}
              purpose="settlement_proof"
              target={s.id}
              value={proof}
              onChange={setProof}
              onBusyChange={setBusy}
            />
          </div>
        </Decision>
      )}
      {acting === 'reverse' && (
        <Decision
          open
          onOpenChange={(o) => !o && done()}
          title={t('reverseTitle')}
          facts={facts}
          confirm={t('reverse')}
          danger
          command={reverse}
          input={() => ({ exception_id: exception.trim(), proof: proof[0]!, reason: why.trim() })}
          ready={uuid.test(exception.trim()) && proof.length > 0 && !!why.trim() && !busy}
          onDone={() => toast(t('reversed'))}
        >
          <p className="text-sm text-muted">{t('reverseHelp')}</p>
          <Votes manager={{ vote: 'empty' }} superAdmin={{ vote: 'empty' }} />
          <Field label={t('exception')} required>
            <RecordPicker kind="exception" value={exception} onChange={setException} />
          </Field>
          <Field label={t('reason')} required>
            <TextInput value={why} onChange={(e) => setWhy(e.target.value)} />
          </Field>
          <div className="grid gap-1">
            <span className="text-sm font-semibold">{t('proof')}</span>
            <EvidencePicker
              label={t('proof')}
              purpose="settlement_proof"
              target={s.id}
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
