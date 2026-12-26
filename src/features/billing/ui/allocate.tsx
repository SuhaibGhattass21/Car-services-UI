'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { Word } from '@/shared/i18n/word';
import { Named, useNames } from '@/shared/names/named';
import { Button } from '@/shared/ui/button';
import { MoneyInput } from '@/shared/ui/controls';
import { Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Allocation,
  allocationsQuery,
  chargeSourcesQuery,
  invoiceLinesQuery,
  invoicesQuery,
  paymentsQuery,
  summaryQuery,
  useAllocate,
} from '../api';
import { allocationsFrom, usedBy } from '../rules';

function Position({ invoice }: { invoice: string }) {
  const t = useTranslations('invoices');
  const a = useTranslations('invoices.allocate');
  const summary = useQuery(summaryQuery(invoice));
  return (
    <QueryView query={summary} empty={t('empty')}>
      {(s) => (
        <Facts
          items={[
            { label: a('invoice'), value: <Ref>{s.ref}</Ref> },
            { label: t('total'), value: <Money minor={s.total} /> },
            { label: t('paid'), value: <Money minor={s.paid} /> },
            { label: t('outstanding'), value: <Money minor={s.outstanding} /> },
          ]}
        />
      )}
    </QueryView>
  );
}

function Reversals({ items }: { items: Allocation[] }) {
  const t = useTranslations('invoices');
  const nameOf = useNames(items.map((a) => a.reversed_by));
  return (
    <ul className="grid gap-2">
      {items.map((a) => (
        <li
          key={a.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
        >
          <span className="flex items-center gap-2">
            <Money minor={a.amount} />
            <Named id={a.invoice_line ?? a.component ?? a.quote ?? a.id} />
          </span>
          {a.reversed_by && (
            <ToneBadge tone="danger">{t('allocate.reversedBy', { ref: nameOf(a.reversed_by) })}</ToneBadge>
          )}
        </li>
      ))}
    </ul>
  );
}

export function AllocatePage({ id }: { id: string }) {
  const t = useTranslations('invoices');
  const a = useTranslations('invoices.allocate');
  const toast = useToast();
  const list = useQuery(paymentsQuery());
  const payment = list.data?.items.find((p) => p.id === id);
  const job = payment?.job ?? '';
  const sources = useQuery({ ...chargeSourcesQuery(job), enabled: !!job });
  const invoices = useQuery({ ...invoicesQuery({ job, state: 'issued' }), enabled: !!job });
  const lines = useQuery({ ...invoiceLinesQuery(), enabled: !!job });
  const done = useQuery(allocationsQuery(id));
  const allocate = useAllocate(payment ?? { id, version: 1 });
  const [amounts, setAmounts] = useState<Record<string, number | null>>({});
  const [open, setOpen] = useState(false);
  const mine = new Set((invoices.data?.items ?? []).map((i) => i.id));
  const charges = (lines.data?.items ?? []).filter((l) => mine.has(l.invoice));
  const kinds: Record<string, 'invoice_line' | 'component'> = {
    ...Object.fromEntries(charges.map((l) => [l.id, 'invoice_line' as const])),
    ...Object.fromEntries((sources.data?.components ?? []).map((c) => [c.id, 'component' as const])),
  };
  const used = usedBy(done.data?.items ?? []);
  const body = allocationsFrom(amounts, kinds);
  const row = (rid: string, label: string, price: number) => (
    <li
      key={rid}
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
    >
      <span className="grid">
        <span className="font-semibold">{label}</span>
        <Money minor={price} />
      </span>
      {used.has(rid) ? (
        <ToneBadge tone="success">{a('used')}</ToneBadge>
      ) : (
        <label className="flex items-center gap-2 text-sm">
          <span>{`${a('typed')}: ${label}`}</span>
          <MoneyInput value={amounts[rid] ?? null} onChange={(v) => setAmounts({ ...amounts, [rid]: v })} />
        </label>
      )}
    </li>
  );
  return (
    <QueryView query={list} empty={a('notFound')}>
      {() =>
        !payment ? (
          <p role="alert">{a('notFound')}</p>
        ) : (
          <div className="grid gap-6">
            <RecordHeader
              reference={payment.transaction_ref ?? payment.payer}
              status={<StatusBadge entity="payment" state={payment.state} />}
              at={payment.updated_at}
              primary={
                payment.state === 'verified' ? (
                  <Button variant="primary" disabled={body.length === 0} onClick={() => setOpen(true)}>
                    {a('apply')}
                  </Button>
                ) : undefined
              }
            />
            <Section title={a('payment')}>
              <Facts items={[{ label: a('amount'), value: <Money minor={payment.amount} /> }]} />
              {payment.state !== 'verified' && <p className="text-sm text-muted">{a('notVerified')}</p>}
              <p className="text-sm text-muted">{a('remainderNote')}</p>
            </Section>
            <Section title={a('open')}>
              <QueryView query={lines} empty={a('noOpen')}>
                {() => (
                  <div className="grid gap-4">
                    <h3 className="text-sm font-semibold">{a('invoiceLines')}</h3>
                    <ul className="grid gap-2">{charges.map((l) => row(l.id, l.description, l.total))}</ul>
                    <h3 className="text-sm font-semibold">{a('fees')}</h3>
                    <ul className="grid gap-2">
                      {(sources.data?.components ?? []).map((c) => row(c.id, c.description, c.amount))}
                    </ul>
                    {body.length === 0 && payment.state === 'verified' && (
                      <p className="text-sm text-muted">{a('none')}</p>
                    )}
                  </div>
                )}
              </QueryView>
            </Section>
            <Section title={a('allocated')}>
              <QueryView query={done} empty={a('noAllocated')}>
                {(page) => <Reversals items={page.items} />}
              </QueryView>
            </Section>
            {invoices.data?.items.map((i) => (
              <Section key={i.id} title={a('summary')}>
                <Position invoice={i.id} />
                <Link className="text-sm underline" href={`/finance/invoices/${i.id}` as Route}>
                  {t('open')}
                </Link>
              </Section>
            ))}
            {open && (
              <Decision
                open
                onOpenChange={setOpen}
                title={a('applyTitle')}
                facts={[
                  { label: a('amount'), value: <Money minor={payment.amount} /> },
                  { label: a('charge'), value: body.length },
                  { label: 'v', value: payment.version },
                ]}
                confirm={a('apply')}
                command={allocate}
                input={() => ({ allocations: body })}
                blocker={({ code }) => (code === 'over_allocated' ? a('tooMuch') : <Word code={code} />)}
                onDone={() => {
                  toast(a('done'));
                  setAmounts({});
                }}
              >
                <p className="text-sm text-muted">{a('applyHelp')}</p>
              </Decision>
            )}
          </div>
        )
      }
    </QueryView>
  );
}
