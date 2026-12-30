'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useWord } from '@/shared/i18n/word';
import { About, Named } from '@/shared/names/named';
import { PolicyPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, DecimalInput, MoneyInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Age, Money, Ref } from '@/shared/ui/data';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type LineInput,
  type Quotation,
  estimatesQuery,
  quoteLinesQuery,
  quotationQuery,
  quotationsQuery,
  sourcingQuery,
  useCreateQuote,
  useSendInputs,
  laborQuery,
} from '../api';
import { type LineDraft, hasServerTotals, lineComplete, mayReadFull } from '../rules';
import { Decision } from '@/shared/ui/decision';
import { useUnsavedGuard } from '@/shared/ui/unsaved';
import { workOrdersForJob } from './work-orders-for-job';
import { Discount, Revisions } from './revisions';

const states = [
  'draft',
  'review',
  'approved',
  'published',
  'accepted',
  'declined',
  'expired',
  'invalidated',
] as const;
const kinds = ['repair', 'roadside', 'diagnostic', 'addon', 'transport', 'substitution'] as const;
const lineKinds = ['labor', 'part', 'transport', 'service', 'fee'] as const;

export function QuotesPage() {
  const word = useWord();
  const t = useTranslations('quotes');
  const s = useTranslations('states.any');
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((v) => ({ value: v, label: s(v) })) },
  ]);
  const query = useQuery(
    quotationsQuery({ state: state.filters.state as Quotation['state'] | undefined }, state.key),
  );
  const columns: Column<Quotation>[] = [
    { id: 'ref', header: t('reference'), cell: (q) => <Ref>{q.ref}</Ref> },
    { id: 'car', header: word('vehicle'), cell: (q) => <About id={q.job} /> },
    { id: 'state', header: t('state'), cell: (q) => <StatusBadge entity="quotation" state={q.state} /> },
    {
      id: 'rev',
      header: t('revision', { n: '' }).trim(),
      cell: (q) => <span className="ltr-data">{`r${q.revision}`}</span>,
      priority: 'low',
    },
    { id: 'kind', header: t('kind'), cell: (q) => t(`kinds.${q.kind}`), priority: 'low' },
    {
      id: 'total',
      header: t('total'),
      cell: (q) => (hasServerTotals(q) ? <Money minor={q.total} /> : <span className="text-muted">—</span>),
    },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(q) => `/quotes/${q.id}`}
        label={t('table')}
        empty={t('empty')}
      />
    </div>
  );
}

/** Cost basis and company fee, on a surface of their own with the label "Finance only" (R-11). */
function InternalPanel({ q, id }: { q: Quotation; id: string }) {
  const t = useTranslations('quotes');
  const lines = useQuery(quoteLinesQuery(id));
  return (
    <section
      aria-label={t('internal')}
      className="grid gap-3 rounded-card border-2 border-dashed border-line-strong bg-sunken p-5"
    >
      <h2 className="flex items-center gap-2 text-lg font-semibold">{t('internal')}</h2>
      <p className="text-sm text-muted">{t('internalHelp')}</p>
      <Facts
        items={[
          { label: t('costBasis'), value: <Money minor={q.cost_basis} /> },
          { label: t('companyFee'), value: <Money minor={q.company_fee} /> },
        ]}
      />
      <QueryView query={lines} empty={t('noLines')}>
        {(page) => (
          <table className="stack w-full text-start text-sm" aria-label={t('internal')}>
            <thead>
              <tr className="text-muted">
                <th className="text-start font-semibold">{t('description')}</th>
                <th className="text-start font-semibold">{t('lineCost')}</th>
                <th className="text-start font-semibold">{t('lineFee')}</th>
              </tr>
            </thead>
            <tbody>
              {page.items.map((l) => (
                <tr key={l.id} className="border-t border-line">
                  <td className="py-1">{l.description}</td>
                  <td data-label={t('lineCost')}>
                    <Money minor={l.cost} />
                  </td>
                  <td data-label={t('lineFee')}>
                    <Money minor={l.fee} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </QueryView>
    </section>
  );
}

export function QuotePage({ id }: { id: string }) {
  const t = useTranslations('quotes');
  const roles = useSession().roles;
  const allowed = mayReadFull(roles);
  const quote = useQuery({ ...quotationQuery(id), enabled: allowed });
  const lines = useQuery({ ...quoteLinesQuery(id), enabled: allowed });
  if (!allowed && roles.includes('SA')) return <Discount id={id} />;
  if (!allowed)
    return (
      <p role="status" className="text-muted">
        {t('financeOnly')}
      </p>
    );
  return (
    <QueryView query={quote} empty={t('empty')}>
      {(q) => (
        <div className="grid gap-6">
          <RecordHeader
            reference={q.ref}
            subject={q.job}
            status={
              <>
                <StatusBadge entity="quotation" state={q.state} />
                <span>{t('revision', { n: q.revision })}</span>
              </>
            }
            at={q.updated_at}
          />
          <Section title={t('title')}>
            <Facts
              items={[
                { label: t('kind'), value: t(`kinds.${q.kind}`) },
                {
                  label: t('total'),
                  value: hasServerTotals(q) ? (
                    <Money minor={q.total} />
                  ) : (
                    <span className="text-muted">{t('noTotalYet')}</span>
                  ),
                },
                { label: t('deposit'), value: <Money minor={q.deposit} /> },
                { label: t('expires'), value: <Age at={q.expires} /> },
                { label: t('terms'), value: q.terms },
              ]}
            />
          </Section>
          <Section title={t('lines')}>
            <QueryView query={lines} empty={t('noLines')}>
              {(page) => (
                <table className="stack w-full text-start" aria-label={t('lines')}>
                  <thead>
                    <tr className="text-sm text-muted">
                      <th className="p-2 text-start font-semibold">{t('description')}</th>
                      <th className="p-2 text-start font-semibold">{t('qty')}</th>
                      <th className="p-2 text-start font-semibold">{t('selling')}</th>
                      <th className="p-2 text-start font-semibold">{t('discount')}</th>
                      <th className="p-2 text-start font-semibold">{t('lineTotal')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.items.map((l) => (
                      <tr key={l.id} className="border-t border-line">
                        <td className="p-2">{l.description}</td>
                        <td data-label={t('qty')} className="p-2">{`${l.qty} ${l.unit}`}</td>
                        <td data-label={t('selling')} className="p-2">
                          <Money minor={l.selling} />
                        </td>
                        <td data-label={t('discount')} className="p-2">
                          <Money minor={l.discount} />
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
          <InternalPanel q={q} id={id} />
        </div>
      )}
    </QueryView>
  );
}

function Inputs({ job }: { job: string }) {
  const t = useTranslations('quotes');
  const toast = useToast();
  const jobVersion = useVersionOf(job, target.job);
  const send = useSendInputs(job, jobVersion);
  const sourcing = useQuery(sourcingQuery(job));
  const orders = useQuery(workOrdersForJob(job));
  const [work, setWork] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [offers, setOffers] = useState<string[]>([]);
  const labor = useQuery({ ...laborQuery(diagnosis), enabled: /^[0-9a-f-]{36}$/.test(diagnosis) });
  return (
    <Section title={t('sendInputs')}>
      <p className="text-sm text-muted">{t('sendHelp')}</p>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('work')} required>
          <Select
            value={work}
            onChange={setWork}
            options={(orders.data?.items ?? []).map((w) => ({ value: w.id, label: w.ref }))}
          />
        </Field>
        <Field label={t('diagnosis')}>
          <RecordPicker kind="diagnosis" value={diagnosis} onChange={setDiagnosis} />
        </Field>
        {labor.data && (
          <p className="text-sm text-muted md:col-start-2">
            {t('laborKnown')}: <Money minor={labor.data.labor} className="font-semibold text-ink" />
          </p>
        )}
      </div>
      {sourcing.data && sourcing.data.items.length > 0 && (
        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold">{t('offers')}</legend>
          {sourcing.data.items.map((o) => (
            <label key={o.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={offers.includes(o.id)}
                onChange={(e) =>
                  setOffers(e.target.checked ? [...offers, o.id] : offers.filter((x) => x !== o.id))
                }
              />
              <Named id={o.id} /> <Money minor={o.cost} /> · {t('available', { n: o.available })}
            </label>
          ))}
        </fieldset>
      )}
      <div>
        <Button
          variant="primary"
          disabled={!work}
          busy={send.isPending}
          onClick={() =>
            send.mutate(
              {
                work,
                ...(diagnosis.trim() ? { diagnosis: diagnosis.trim() } : {}),
                ...(offers.length ? { supplier_offers: offers } : {}),
              },
              { onSuccess: () => toast(t('sent')) },
            )
          }
        >
          {t('sendInputs')}
        </Button>
      </div>
    </Section>
  );
}

const blank = (): LineDraft & { part: string; brand: string; condition: string; warranty: string } => ({
  work: '',
  kind: 'labor',
  description: '',
  qty: '1',
  unit: '',
  cost: null,
  selling: null,
  discount: null,
  fee: null,
  part: '',
  brand: '',
  condition: '',
  warranty: '',
});

function Compose({ job }: { job: string }) {
  const t = useTranslations('quotes');
  const toast = useToast();
  const jobVersion = useVersionOf(job, target.job);
  const create = useCreateQuote(job, jobVersion);
  const estimates = useQuery(estimatesQuery(job));
  const sourcing = useQuery(sourcingQuery(job));
  const orders = useQuery(workOrdersForJob(job));
  const [lines, setLines] = useState([blank()]);
  const [kind, setKind] = useState<Quotation['kind']>('repair');
  const [policy, setPolicy] = useState<string | null>(null);
  const [terms, setTerms] = useState('');
  const [expires, setExpires] = useState<string | null>(null);
  const [deposit, setDeposit] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const set = (i: number, patch: Partial<ReturnType<typeof blank>>) =>
    setLines((all) => all.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const ready =
    lines.length > 0 &&
    lines.every(lineComplete) &&
    !!policy &&
    !!terms.trim() &&
    !!expires &&
    deposit !== null;
  const [open, setOpen] = useState(false);
  useUnsavedGuard(!!terms || lines.some((l) => !!l.description || l.cost !== null || l.selling !== null));
  return (
    <div className="grid gap-6">
      <Section title={t('inputs')}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid content-start gap-2">
            <h3 className="font-semibold">{t('estimates')}</h3>
            <QueryView query={estimates} empty={t('noEstimates')}>
              {(page) =>
                page.items.length === 0 ? (
                  <p className="text-muted">{t('noEstimates')}</p>
                ) : (
                  <ul className="grid gap-1">
                    {page.items.map((e) => (
                      <li
                        key={e.id}
                        className="flex justify-between rounded-md border border-line bg-surface px-3 py-2 text-sm"
                      >
                        <Named id={e.work} />
                        <span>
                          {t('labor')}: <Money minor={e.labor} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )
              }
            </QueryView>
          </div>
          <div className="grid content-start gap-2">
            <h3 className="font-semibold">{t('sourcing')}</h3>
            <QueryView query={sourcing} empty={t('noSourcing')}>
              {(page) =>
                page.items.length === 0 ? (
                  <p className="text-muted">{t('noSourcing')}</p>
                ) : (
                  <ul className="grid gap-1">
                    {page.items.map((o) => (
                      <li
                        key={o.id}
                        className="flex justify-between rounded-md border border-line bg-surface px-3 py-2 text-sm"
                      >
                        <Named id={o.part} />
                        <Money minor={o.cost} />
                      </li>
                    ))}
                  </ul>
                )
              }
            </QueryView>
          </div>
        </div>
      </Section>
      <Section title={t('newQuote')}>
        <p className="text-sm text-muted">{t('quoteHelp')}</p>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t('kind')} required>
            <Select
              bare
              value={kind}
              onChange={(k) => setKind(k as Quotation['kind'])}
              options={kinds.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
            />
          </Field>
          <Field label={t('policy')} required error={tried && !policy ? { message: 'required' } : undefined}>
            <PolicyPicker value={policy} onChange={setPolicy} />
          </Field>
          <Field
            label={t('expiresInput')}
            required
            error={tried && !expires ? { message: 'required' } : undefined}
          >
            <DateTimeInput value={expires} onChange={setExpires} />
          </Field>
          <Field
            label={t('depositInput')}
            required
            error={tried && deposit === null ? { message: 'required' } : undefined}
          >
            <MoneyInput value={deposit} onChange={setDeposit} />
          </Field>
        </div>
        <Field
          label={t('termsInput')}
          required
          error={tried && !terms.trim() ? { message: 'required' } : undefined}
        >
          <TextArea value={terms} onChange={(e) => setTerms(e.target.value)} />
        </Field>
        <div className="grid gap-4">
          {lines.map((l, i) => (
            <fieldset key={i} className="grid gap-3 rounded-md border border-line p-3 md:grid-cols-3">
              <legend className="px-1 text-sm font-semibold">{`${t('lines')} ${i + 1}`}</legend>
              <Field label={`${t('workPicker')} ${i + 1}`} required>
                <Select
                  value={l.work}
                  onChange={(work) => set(i, { work })}
                  options={(orders.data?.items ?? []).map((w) => ({ value: w.id, label: w.ref }))}
                />
              </Field>
              <Field label={`${t('lineKind')} ${i + 1}`} required>
                <Select
                  bare
                  value={l.kind}
                  onChange={(k) => set(i, { kind: k })}
                  options={lineKinds.map((k) => ({ value: k, label: t(`lineKinds.${k}`) }))}
                />
              </Field>
              <Field label={`${t('description')} ${i + 1}`} required>
                <TextInput value={l.description} onChange={(e) => set(i, { description: e.target.value })} />
              </Field>
              <Field label={`${t('qty')} ${i + 1}`} required>
                <DecimalInput value={l.qty} onChange={(qty) => set(i, { qty })} />
              </Field>
              <Field label={`${t('unit')} ${i + 1}`} required>
                <TextInput value={l.unit} onChange={(e) => set(i, { unit: e.target.value })} />
              </Field>
              <Field label={`${t('cost')} ${i + 1}`} required>
                <MoneyInput value={l.cost} onChange={(cost) => set(i, { cost })} />
              </Field>
              <Field label={`${t('sellingInput')} ${i + 1}`} required>
                <MoneyInput value={l.selling} onChange={(selling) => set(i, { selling })} />
              </Field>
              <Field label={`${t('discountInput')} ${i + 1}`} required>
                <MoneyInput value={l.discount} onChange={(discount) => set(i, { discount })} />
              </Field>
              <Field label={`${t('feeInput')} ${i + 1}`} required>
                <MoneyInput value={l.fee} onChange={(fee) => set(i, { fee })} />
              </Field>
              <Field label={`${t('brand')} ${i + 1}`}>
                <TextInput value={l.brand} onChange={(e) => set(i, { brand: e.target.value })} />
              </Field>
              <Field label={`${t('condition')} ${i + 1}`}>
                <TextInput value={l.condition} onChange={(e) => set(i, { condition: e.target.value })} />
              </Field>
              <Field label={`${t('warranty')} ${i + 1}`}>
                <TextInput value={l.warranty} onChange={(e) => set(i, { warranty: e.target.value })} />
              </Field>
              <div className="md:col-span-3">
                <Button size="sm" variant="quiet" onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                  {t('removeLine', { n: i + 1 })}
                </Button>
              </div>
            </fieldset>
          ))}
          <div>
            <Button size="sm" onClick={() => setLines([...lines, blank()])}>
              {t('addLine')}
            </Button>
          </div>
        </div>
        {tried && !ready && (
          <p role="alert" className="text-sm text-danger-fg">
            {t('needLines')}
          </p>
        )}
        <div>
          <Button
            variant="primary"
            onClick={() => {
              setTried(true);
              if (ready) setOpen(true);
            }}
          >
            {t('save')}
          </Button>
        </div>
      </Section>
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('newQuote')}
          facts={[
            { label: t('kind'), value: t(`kinds.${kind}`) },
            { label: t('deposit'), value: <Money minor={deposit ?? 0} /> },
          ]}
          confirm={t('save')}
          command={create}
          input={() => ({
            kind,
            policy: policy!,
            terms: terms.trim(),
            expires: expires!,
            deposit: deposit ?? 0,
            lines: lines.map<LineInput>((l) => ({
              work: l.work,
              kind: l.kind as LineInput['kind'],
              description: l.description.trim(),
              qty: Number(l.qty),
              unit: l.unit.trim(),
              cost: l.cost ?? 0,
              selling: l.selling ?? 0,
              discount: l.discount ?? 0,
              fee: l.fee ?? 0,
              ...(l.brand.trim() ? { brand: l.brand.trim() } : {}),
              ...(l.condition.trim() ? { condition: l.condition.trim() } : {}),
              ...(l.warranty.trim() ? { warranty: l.warranty.trim() } : {}),
            })),
          })}
          onDone={() => {
            toast(t('saved'));
            setLines([blank()]);
            setTerms('');
            setTried(false);
          }}
        >
          <p className="text-sm text-muted">{t('quoteHelp')}</p>
        </Decision>
      )}
    </div>
  );
}

/** The Quotes tab of a job. Finance prices; Technical and Proc only send inputs. */
export function JobQuotes({ job }: { job: string }) {
  const t = useTranslations('quotes');
  const roles = useSession().roles;
  const finance = mayReadFull(roles);
  const list = useQuery({ ...quotationsQuery({ job }), enabled: finance });
  return (
    <div className="grid gap-6">
      <Revisions job={job} />
      {(roles.includes('Technical') || roles.includes('Proc')) && <Inputs job={job} />}
      {finance && (
        <>
          <Compose job={job} />
          <Section title={t('title')}>
            <QueryView query={list} empty={t('empty')}>
              {(page) => (
                <ul className="grid gap-2">
                  {page.items.map((q) => (
                    <li
                      key={q.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                    >
                      <Ref>{q.ref}</Ref>
                      <span className="flex items-center gap-2">
                        {hasServerTotals(q) && <Money minor={q.total} />}
                        <StatusBadge entity="quotation" state={q.state} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Section>
        </>
      )}
      {!finance && !(roles.includes('Technical') || roles.includes('Proc')) && (
        <p className="text-muted">{t('financeOnly')}</p>
      )}
    </div>
  );
}
