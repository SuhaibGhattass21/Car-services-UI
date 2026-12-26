'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { EvidenceGrid } from '@/shared/evidence/evidence-grid';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { Named } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Checkbox, DateTimeInput, MoneyInput, Select, TextInput } from '@/shared/ui/controls';
import { Age, Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Drawer } from '@/shared/ui/drawer';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type Payment, paymentsQuery, useRecordPayment, useVerifyPayment } from '../api';
import { duplicatesOf, paymentComplete } from '../rules';

function Review({ payment, all, onClose }: { payment: Payment; all: Payment[]; onClose: () => void }) {
  const t = useTranslations('billing.payments');
  const allocateLabel = useTranslations('invoices.allocate');
  const toast = useToast();
  const verify = useVerifyPayment(payment);
  const [acting, setActing] = useState<'verify' | 'reject' | null>(null);
  const [checked, setChecked] = useState(false);
  const dups = duplicatesOf(payment, all);
  return (
    <Drawer open onOpenChange={(o) => !o && onClose()} title={t('reviewTitle')}>
      <div className="grid gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Section title={t('entered')}>
            <Facts
              items={[
                { label: t('method'), value: t(`methods.${payment.method}`) },
                { label: t('amount'), value: <Money minor={payment.amount} /> },
                { label: t('payer'), value: payment.payer },
                {
                  label: t('reference'),
                  value: payment.transaction_ref ? <Ref>{payment.transaction_ref}</Ref> : '—',
                },
                { label: t('received'), value: <Age at={payment.received} /> },
                { label: t('request'), value: <Named id={payment.request} /> },
              ]}
            />
            {payment.state === 'verified' && (
              <Link className="text-sm underline" href={`/finance/payments/${payment.id}` as Route}>
                {allocateLabel('apply')}
              </Link>
            )}
          </Section>
          <Section title={t('proofSide')}>
            {payment.proof ? (
              <EvidenceGrid items={[{ id: payment.proof, mediaType: 'image/jpeg', label: t('proof') }]} />
            ) : (
              <p className="text-muted">{t('noProof')}</p>
            )}
          </Section>
        </div>
        {dups.length > 0 && (
          <div role="alert" className="grid gap-2 rounded-md bg-waiting-bg p-3 text-waiting-fg">
            <p className="font-semibold">{t('duplicate', { ref: payment.transaction_ref ?? '' })}</p>
            <Checkbox label={t('notDuplicate')} checked={checked} onChange={setChecked} />
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            disabled={dups.length > 0 && !checked}
            onClick={() => setActing('verify')}
          >
            {t('verify')}
          </Button>
          <Button variant="danger" onClick={() => setActing('reject')}>
            {t('reject')}
          </Button>
        </div>
      </div>
      {acting && (
        <Decision
          open
          onOpenChange={(o) => !o && setActing(null)}
          title={t(acting === 'verify' ? 'verifyTitle' : 'rejectTitle')}
          facts={[
            { label: t('amount'), value: <Money minor={payment.amount} /> },
            { label: t('request'), value: <Named id={payment.request} /> },
            { label: t('version'), value: payment.version },
          ]}
          confirm={t(acting)}
          danger={acting === 'reject'}
          reason={acting === 'reject' ? { label: t('reason'), required: true } : undefined}
          command={verify}
          input={(reason) =>
            acting === 'verify' ? { decision: 'verify' as const } : { decision: 'reject' as const, reason }
          }
          onDone={() => {
            toast(t(acting === 'verify' ? 'verified' : 'rejected'));
            onClose();
          }}
        />
      )}
    </Drawer>
  );
}

function Record() {
  const t = useTranslations('billing.payments');
  const roles = useSession().roles;
  const finance = roles.includes('Finance');
  const toast = useToast();
  const record = useRecordPayment();
  const [v, setV] = useState({ request: '', payer: '', ref: '', method: 'cash' as 'cash' | 'instapay' });
  const [amount, setAmount] = useState<number | null>(null);
  const [received, setReceived] = useState<string | null>(null);
  const [proof, setProof] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const need = (ok: boolean) => (tried && !ok ? { message: 'required' } : undefined);
  const method = finance ? v.method : 'cash';
  const complete = paymentComplete({ method, transaction_ref: v.ref, proof: proof[0] });
  const ok = !!v.request.trim() && amount !== null && !!v.payer.trim() && !!received && complete;
  return (
    <Section title={t('record')}>
      <p className="text-sm text-muted">{finance ? t('recordHelp') : t('cashOnly')}</p>
      <form
        noValidate
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!ok) return;
          record.mutate(
            {
              request: v.request.trim(),
              method,
              amount: amount!,
              payer: v.payer.trim(),
              received: received!,
              ...(v.ref.trim() ? { transaction_ref: v.ref.trim() } : {}),
              ...(proof[0] ? { proof: proof[0] } : {}),
            },
            {
              onSuccess: () => {
                toast(t('saved'));
                setV({ request: '', payer: '', ref: '', method: 'cash' });
                setAmount(null);
                setReceived(null);
                setProof([]);
                setTried(false);
              },
            },
          );
        }}
      >
        <Field label={t('requestId')} required error={need(!!v.request.trim())}>
          <RecordPicker kind="request" value={v.request} onChange={(request) => setV({ ...v, request })} />
        </Field>
        {finance && (
          <Field label={t('method')} required>
            <Select
              bare
              value={v.method}
              onChange={(m) => setV({ ...v, method: m as 'cash' })}
              options={(['cash', 'instapay'] as const).map((m) => ({ value: m, label: t(`methods.${m}`) }))}
            />
          </Field>
        )}
        <Field label={t('amount')} required error={need(amount !== null)}>
          <MoneyInput value={amount} onChange={setAmount} />
        </Field>
        <Field label={t('paidBy')} required error={need(!!v.payer.trim())}>
          <TextInput value={v.payer} onChange={(e) => setV({ ...v, payer: e.target.value })} />
        </Field>
        <Field label={t('received')} required error={need(!!received)}>
          <DateTimeInput value={received} onChange={setReceived} />
        </Field>
        {method === 'instapay' && (
          <>
            <Field label={t('reference')} required error={need(!!v.ref.trim())}>
              <TextInput dir="ltr" value={v.ref} onChange={(e) => setV({ ...v, ref: e.target.value })} />
            </Field>
            <div className="grid gap-1 md:col-span-2">
              <span className="text-sm font-semibold">{t('proof')}</span>
              <EvidencePicker
                label={t('proof')}
                purpose="payment_proof"
                value={proof}
                onChange={setProof}
                onBusyChange={setBusy}
              />
              {tried && !complete && (
                <p role="alert" className="text-sm text-danger-fg">
                  {t('needProof')}
                </p>
              )}
            </div>
          </>
        )}
        <div>
          <Button type="submit" variant="primary" busy={record.isPending} disabled={busy}>
            {t('save')}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function List({ items, all, onOpen }: { items: Payment[]; all: Payment[]; onOpen: (p: Payment) => void }) {
  const t = useTranslations('billing.payments');
  return (
    <ul className="grid gap-2">
      {items.map((p) => (
        <li
          key={p.id}
          className="openable flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-4"
        >
          <div className="grid gap-1">
            <span className="flex items-center gap-2 font-semibold">
              <Money minor={p.amount} />{' '}
              <span className="text-sm font-normal text-muted">{t(`methods.${p.method}`)}</span>
            </span>
            <span className="text-sm text-muted">
              {p.payer} · <Age at={p.received} />
            </span>
          </div>
          <div className="relative z-10 flex items-center gap-2">
            {duplicatesOf(p, all).length > 0 && (
              <ToneBadge tone="waiting">{p.transaction_ref ?? ''}</ToneBadge>
            )}
            <StatusBadge entity="payment" state={p.state} />
            {p.state === 'pending' && (
              <Button size="sm" onClick={() => onOpen(p)}>
                {t('review')}
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PaymentsPage() {
  const t = useTranslations('billing.payments');
  const roles = useSession().roles;
  const finance = roles.includes('Finance');
  const query = useQuery({ ...paymentsQuery(), enabled: finance });
  const [open, setOpen] = useState<Payment | null>(null);
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      {finance && (
        <QueryView query={query} empty={t('emptyPending')}>
          {(page) => {
            const pending = page.items.filter((p) => p.state === 'pending');
            const done = page.items.filter((p) => p.state !== 'pending');
            return (
              <div className="grid gap-6">
                <section aria-label={t('pending')} className="grid gap-2">
                  <h2 className="text-xl font-semibold">{t('pending')}</h2>
                  {pending.length ? (
                    <List items={pending} all={page.items} onOpen={setOpen} />
                  ) : (
                    <p className="text-muted">{t('emptyPending')}</p>
                  )}
                </section>
                <section aria-label={t('recent')} className="grid gap-2">
                  <h2 className="text-xl font-semibold">{t('recent')}</h2>
                  {done.length ? (
                    <List items={done} all={page.items} onOpen={setOpen} />
                  ) : (
                    <p className="text-muted">{t('emptyRecent')}</p>
                  )}
                </section>
                {open && <Review payment={open} all={page.items} onClose={() => setOpen(null)} />}
              </div>
            );
          }}
        </QueryView>
      )}
      <Record />
    </div>
  );
}
