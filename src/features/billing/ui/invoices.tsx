'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWord } from '@/shared/i18n/word';
import { About } from '@/shared/names/named';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/controls';
import { Age, Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Invoice,
  chargeSourcesQuery,
  invoiceLinesQuery,
  invoiceQuery,
  invoicesQuery,
  summaryQuery,
  useCreateInvoice,
  useIssueInvoice,
} from '../api';
import { invoiceDifference, invoiced } from '../rules';

const states = ['draft', 'issued', 'superseded', 'settled'] as const;

export function InvoicesPage() {
  const word = useWord();
  const t = useTranslations('invoices');
  const s = useTranslations('states.any');
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((v) => ({ value: v, label: s(v) })) },
  ]);
  const query = useQuery(
    invoicesQuery({ state: state.filters.state as Invoice['state'] | undefined }, state.key),
  );
  const columns: Column<Invoice>[] = [
    { id: 'ref', header: t('reference'), cell: (i) => <Ref>{i.ref}</Ref> },
    { id: 'car', header: word('vehicle'), cell: (i) => <About id={i.job} /> },
    { id: 'state', header: t('state'), cell: (i) => <StatusBadge entity="invoice" state={i.state} /> },
    {
      id: 'rev',
      header: t('revision', { n: '' }).trim(),
      cell: (i) => <span className="ltr-data">{`r${i.revision}`}</span>,
      priority: 'low',
    },
    { id: 'total', header: t('total'), cell: (i) => <Money minor={i.total} /> },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(i) => `/finance/invoices/${i.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}

function Issue({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const t = useTranslations('invoices');
  const toast = useToast();
  const issue = useIssueInvoice(invoice);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('issueTitle')}
      facts={[
        { label: t('reference'), value: <Ref>{invoice.ref}</Ref> },
        { label: t('total'), value: <Money minor={invoice.total} /> },
        { label: t('revision', { n: invoice.revision }), value: invoice.revision },
        { label: 'v', value: invoice.version },
      ]}
      confirm={t('issue')}
      command={issue}
      input={() => undefined}
      onDone={() => toast(t('issuedToast'))}
    >
      <p className="text-sm text-muted">{t('issueHelp')}</p>
    </Decision>
  );
}

function Correct({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const t = useTranslations('invoices');
  const toast = useToast();
  const jobVersion = useVersionOf(invoice.job, target.job);
  const create = useCreateInvoice(invoice.job, jobVersion);
  const lines = useQuery(invoiceLinesQuery(invoice.id));
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('correctTitle')}
      facts={[
        { label: t('reference'), value: <Ref>{invoice.ref}</Ref> },
        { label: t('revision', { n: invoice.revision }), value: invoice.revision },
        { label: 'v', value: invoice.version },
      ]}
      confirm={t('correct')}
      reason={{ label: t('reason'), required: true }}
      command={create}
      input={(reason) => ({
        previous: invoice.id,
        reason,
        source_lines: (lines.data?.items ?? []).flatMap((l) => (l.quote_line ? [l.quote_line] : [])),
        fee_components: (lines.data?.items ?? []).flatMap((l) => (l.component ? [l.component] : [])),
      })}
      ready={!!lines.data}
      onDone={() => toast(t('created'))}
    >
      <p className="text-sm text-muted">{t('correctHelp')}</p>
    </Decision>
  );
}

export function InvoicePage({ id }: { id: string }) {
  const t = useTranslations('invoices');
  const router = useRouter();
  const invoice = useQuery(invoiceQuery(id));
  const lines = useQuery(invoiceLinesQuery(id));
  const summary = useQuery(summaryQuery(id));
  const previous = useQuery({
    ...invoiceQuery(invoice.data?.previous ?? ''),
    enabled: !!invoice.data?.previous,
  });
  const previousLines = useQuery({
    ...invoiceLinesQuery(invoice.data?.previous),
    enabled: !!invoice.data?.previous,
  });
  const [dialog, setDialog] = useState<'issue' | 'correct' | null>(null);
  return (
    <QueryView query={invoice} empty={t('empty')}>
      {(i) => {
        const diff =
          previous.data && previousLines.data && lines.data
            ? invoiceDifference(
                { ...previous.data, lines: previousLines.data.items },
                { ...i, lines: lines.data.items },
              )
            : [];
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={i.ref}
              subject={i.job}
              status={
                <>
                  <StatusBadge entity="invoice" state={i.state} />
                  <span>{t('revision', { n: i.revision })}</span>
                </>
              }
              at={i.updated_at}
              primary={
                i.state === 'draft' ? (
                  <Button variant="primary" onClick={() => setDialog('issue')}>
                    {t('issue')}
                  </Button>
                ) : undefined
              }
              actions={[
                ...(i.state === 'issued'
                  ? [{ id: 'correct', label: t('correct'), onSelect: () => setDialog('correct') }]
                  : []),
                {
                  id: 'print',
                  label: t('print'),
                  onSelect: () => router.push(`/finance/invoices/${i.id}/print` as Route),
                },
              ]}
            />
            <Section title={t('money')}>
              <Facts
                items={[
                  { label: t('total'), value: <Money minor={i.total} /> },
                  { label: t('discount'), value: <Money minor={i.discount} /> },
                  ...(i.taxes ? [{ label: t('taxes'), value: <Money minor={i.taxes} /> }] : []),
                  ...(summary.data
                    ? [
                        { label: t('paid'), value: <Money minor={summary.data.paid} /> },
                        { label: t('outstanding'), value: <Money minor={summary.data.outstanding} /> },
                      ]
                    : []),
                  ...(i.issued ? [{ label: t('issued'), value: <Age at={i.issued} /> }] : []),
                ]}
              />
              {i.state === 'draft' && <p className="text-sm text-muted">{t('draftHelp')}</p>}
            </Section>
            <Section title={t('lines')}>
              <QueryView query={lines} empty={t('noLines')}>
                {(page) => (
                  <table className="stack w-full text-start" aria-label={t('lines')}>
                    <thead>
                      <tr className="text-sm text-muted">
                        <th className="p-2 text-start font-semibold">{t('description')}</th>
                        <th className="p-2 text-start font-semibold">{t('qty')}</th>
                        <th className="p-2 text-start font-semibold">{t('price')}</th>
                        <th className="p-2 text-start font-semibold">{t('lineTotal')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.items.map((l) => (
                        <tr key={l.id} className="border-t border-line">
                          <td className="p-2">{l.description}</td>
                          <td data-label={t('qty')} className="p-2">
                            {l.qty}
                          </td>
                          <td data-label={t('price')} className="p-2">
                            <Money minor={l.price} />
                          </td>
                          <td data-label={t('lineTotal')} className="p-2 font-semibold">
                            <Money minor={l.total} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </QueryView>
            </Section>
            {i.previous && (
              <Section title={t('difference')}>
                {diff.length === 0 ? (
                  <p className="text-muted">{t('noDifference')}</p>
                ) : (
                  <ul className="grid gap-1 text-sm">
                    {diff.map((c) => (
                      <li key={c.path}>
                        <span dir="ltr" className="font-semibold">
                          {c.path}
                        </span>
                        : <Money minor={Number(c.before ?? 0)} /> {'→'} <Money minor={Number(c.now ?? 0)} />
                      </li>
                    ))}
                  </ul>
                )}
                <Link className="text-sm underline" href={`/finance/invoices/${i.previous}` as Route}>
                  {t('open')}
                </Link>
              </Section>
            )}
            {dialog === 'issue' && <Issue invoice={i} onClose={() => setDialog(null)} />}
            {dialog === 'correct' && <Correct invoice={i} onClose={() => setDialog(null)} />}
          </div>
        );
      }}
    </QueryView>
  );
}

/** Choose accepted charges that are not on an invoice yet. The draft's total comes from the server. */
export function JobMoney({ job }: { job: string }) {
  const t = useTranslations('invoices');
  const toast = useToast();
  const jobVersion = useVersionOf(job, target.job);
  const create = useCreateInvoice(job, jobVersion);
  const sources = useQuery(chargeSourcesQuery(job));
  const invoices = useQuery(invoicesQuery({ job }));
  const taken = useQuery(invoiceLinesQuery());
  const [lines, setLines] = useState<string[]>([]);
  const [comps, setComps] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const used = invoiced(taken.data?.items ?? [], invoices.data?.items ?? []);
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => (on: boolean) =>
    set(on ? [...list, id] : list.filter((x) => x !== id));
  return (
    <div className="grid gap-6">
      <Section title={t('pick')}>
        <QueryView query={sources} empty={t('none')}>
          {(s) => (
            <div className="grid gap-4">
              <fieldset className="grid gap-1">
                <legend className="text-sm font-semibold">{t('quoteLines')}</legend>
                {s.lines.map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-2">
                    <Checkbox
                      label={l.description}
                      disabled={used.has(l.id)}
                      checked={lines.includes(l.id)}
                      onChange={toggle(lines, setLines, l.id)}
                    />
                    {used.has(l.id) ? (
                      <span className="text-sm text-muted">{t('alreadyInvoiced')}</span>
                    ) : (
                      <Money minor={l.selling} />
                    )}
                  </div>
                ))}
              </fieldset>
              <fieldset className="grid gap-1">
                <legend className="text-sm font-semibold">{t('fees')}</legend>
                {s.components.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <Checkbox
                      label={c.description}
                      disabled={used.has(c.id)}
                      checked={comps.includes(c.id)}
                      onChange={toggle(comps, setComps, c.id)}
                    />
                    {used.has(c.id) ? (
                      <span className="text-sm text-muted">{t('alreadyInvoiced')}</span>
                    ) : (
                      <Money minor={c.amount} />
                    )}
                  </div>
                ))}
              </fieldset>
              {lines.length + comps.length === 0 && <p className="text-sm text-muted">{t('pickSome')}</p>}
              <div>
                <Button
                  variant="primary"
                  disabled={lines.length + comps.length === 0}
                  onClick={() => setOpen(true)}
                >
                  {t('create')}
                </Button>
              </div>
            </div>
          )}
        </QueryView>
      </Section>
      <Section title={t('title')}>
        <QueryView query={invoices} empty={t('empty')}>
          {(page) => (
            <ul className="grid gap-2">
              {page.items.map((i) => (
                <li
                  key={i.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                >
                  <Link href={`/finance/invoices/${i.id}` as Route} className="font-semibold">
                    <Ref>{i.ref}</Ref>
                  </Link>
                  <span className="flex items-center gap-2">
                    <Money minor={i.total} />
                    <StatusBadge entity="invoice" state={i.state} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Section>
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('create')}
          facts={[
            { label: t('quoteLines'), value: lines.length },
            { label: t('fees'), value: comps.length },
          ]}
          confirm={t('create')}
          command={create}
          input={() => ({ source_lines: lines, fee_components: comps })}
          onDone={() => {
            toast(t('created'));
            setLines([]);
            setComps([]);
          }}
        >
          <p className="text-sm text-muted">{t('draftHelp')}</p>
        </Decision>
      )}
    </div>
  );
}
