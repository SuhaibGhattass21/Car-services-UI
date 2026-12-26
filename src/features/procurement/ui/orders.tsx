'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { useWord } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { ListPicker, PartnerPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { MoneyInput, Segmented, TextInput, DecimalInput } from '@/shared/ui/controls';
import { Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type OrderLine,
  type Purchase,
  departmentOptionsQuery,
  managerViewQuery,
  purchaseLinesQuery,
  purchaseQuery,
  purchasesQuery,
  useAuthorize,
  useCancelPurchase,
  useClosePurchase,
  useCreatePurchase,
  useOrder,
  useRevise,
} from '../api';
import {
  type Gate,
  cleanFor,
  gates,
  mayAuthorize,
  mayCancelPurchase,
  mayClose,
  mayOrder,
  mayRevise,
  readsManagerView,
} from '../rules';

const states = ['draft', 'approved', 'ordered', 'partial', 'received', 'closed', 'cancelled'] as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const blank = { quote_line: '', description: '', qty: '', unit: '', cost: null as number | null };
type Draft = typeof blank;

function Lines({
  kind,
  lines,
  onChange,
}: {
  kind: 'job' | 'internal';
  lines: Draft[];
  onChange: (l: Draft[]) => void;
}) {
  const t = useTranslations('procurement.orders');
  const set = (i: number, patch: Partial<Draft>) =>
    onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="grid gap-3">
      {lines.map((l, i) => (
        <div key={i} className="grid gap-2 rounded-md border border-line p-3 md:grid-cols-2">
          <Field label={t('description')} required>
            <TextInput value={l.description} onChange={(e) => set(i, { description: e.target.value })} />
          </Field>
          <Field label={t('unit')} required>
            <TextInput value={l.unit} onChange={(e) => set(i, { unit: e.target.value })} />
          </Field>
          <Field label={t('qty')} required>
            <DecimalInput value={l.qty} onChange={(qty) => set(i, { qty })} />
          </Field>
          <Field label={t('cost')} required>
            <MoneyInput value={l.cost} onChange={(cost) => set(i, { cost })} />
          </Field>
          {kind === 'job' && (
            <Field label={t('quoteLine')} hint={t('quoteLineHelp')}>
              <TextInput
                dir="ltr"
                value={l.quote_line}
                onChange={(e) => set(i, { quote_line: e.target.value })}
              />
            </Field>
          )}
        </div>
      ))}
      <div>
        <Button type="button" onClick={() => onChange([...lines, blank])}>
          {t('addLine')}
        </Button>
      </div>
    </div>
  );
}
const toLines = (kind: 'job' | 'internal', drafts: Draft[]): OrderLine[] =>
  cleanFor(
    kind,
    drafts.map((d) => ({
      description: d.description.trim(),
      unit: d.unit.trim(),
      qty: Number(d.qty),
      cost: d.cost ?? 0,
      ...(uuid.test(d.quote_line.trim()) ? { quote_line: d.quote_line.trim() } : {}),
    })),
  );
const complete = (drafts: Draft[]) =>
  drafts.length > 0 &&
  drafts.every((d) => d.description.trim() && d.unit.trim() && Number(d.qty) > 0 && d.cost !== null);

function Create({ onClose }: { onClose: () => void }) {
  const locale = useLocale();
  const t = useTranslations('procurement.orders');
  const toast = useToast();
  const create = useCreatePurchase();
  const [kind, setKind] = useState<'job' | 'internal' | null>(null);
  const [job, setJob] = useState('');
  const [department, setDepartment] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [v, setV] = useState({ location: '', terms: '' });
  const [lines, setLines] = useState<Draft[]>([blank]);
  const departments = useQuery(departmentOptionsQuery());
  const ready =
    !!kind &&
    !!provider &&
    !!v.location.trim() &&
    !!v.terms.trim() &&
    complete(lines) &&
    (kind === 'job' ? uuid.test(job.trim()) : !!department);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('newTitle')}
      facts={[]}
      confirm={t('new')}
      command={create}
      input={() => ({
        kind: kind!,
        provider: provider!,
        location: v.location.trim(),
        terms: v.terms.trim(),
        lines: toLines(kind!, lines),
        ...(kind === 'job' ? { job: job.trim() } : { department: department! }),
      })}
      ready={ready}
      onDone={() => toast(t('created'))}
    >
      <p className="text-sm text-muted">{t('kindFirst')}</p>
      <Segmented
        label={t('kind')}
        value={kind ?? ''}
        onChange={(k) => setKind(k as 'job' | 'internal')}
        disabled={!!kind}
        options={(['job', 'internal'] as const).map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
      />
      {kind === 'job' && (
        <Field label={t('job')} hint={t('jobHelp')} required>
          <RecordPicker kind="job" value={job} onChange={setJob} />
        </Field>
      )}
      {kind === 'internal' && (
        <Field label={t('department')} required>
          <ListPicker
            query={departments}
            options={(items) =>
              items.map((d) => ({ value: d.id, label: locale === 'ar' ? d.name_ar : d.name_en }))
            }
            thing={t('department')}
            things={t('department')}
            value={department}
            onChange={setDepartment}
            select
          />
        </Field>
      )}
      {kind && (
        <>
          <Field label={t('provider')} required>
            <PartnerPicker value={provider} onChange={setProvider} />
          </Field>
          <Field label={t('location')} required>
            <TextInput value={v.location} onChange={(e) => setV({ ...v, location: e.target.value })} />
          </Field>
          <Field label={t('terms')} required>
            <TextInput value={v.terms} onChange={(e) => setV({ ...v, terms: e.target.value })} />
          </Field>
          <Lines kind={kind} lines={lines} onChange={setLines} />
        </>
      )}
    </Decision>
  );
}

export function OrdersPage() {
  const word = useWord();
  const t = useTranslations('procurement.orders');
  const roles = useSession().roles;
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((s) => ({ value: s, label: t(`states.${s}`) })) },
  ]);
  const query = useQuery(purchasesQuery(state.filters.state as Purchase['state'] | undefined, state.key));
  const [adding, setAdding] = useState(false);
  const columns: Column<Purchase>[] = [
    { id: 'ref', header: t('ref'), cell: (p) => <Ref>{p.ref}</Ref> },
    {
      id: 'kind',
      header: t('kind'),
      cell: (p) => (
        <ToneBadge tone={p.kind === 'job' ? 'progress' : 'neutral'}>{t(`kinds.${p.kind}`)}</ToneBadge>
      ),
    },
    { id: 'partner', header: word('provider'), cell: (p) => <Named id={p.provider} />, priority: 'low' },
    { id: 'state', header: t('state'), cell: (p) => <StatusBadge entity="purchase" state={p.state} /> },
    { id: 'total', header: t('total'), cell: (p) => <Money minor={p.total} />, priority: 'low' },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {roles.includes('Proc') && (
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
        rowHref={(p) => `/procurement/orders/${p.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {adding && <Create onClose={() => setAdding(false)} />}
    </div>
  );
}

/** What still stops the order, in words. `other` names a code this page does not know. */
const gateWord = (
  t: ReturnType<typeof useTranslations<'procurement.orders'>>,
  code: string,
  other: (code: string) => string,
) =>
  (['customer', 'deposit', 'authorization'] as const).includes(code as Gate)
    ? t(`blocked.${code as Gate}`)
    : other(code);

function Gates({ p, refused }: { p: Purchase; refused: string[] }) {
  const t = useTranslations('procurement.orders');
  const g = gates(p, refused);
  if (!g)
    return (
      <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
        {t('internalNote')}
      </p>
    );
  const tone = { met: 'success', open: 'danger', unknown: 'neutral' } as const;
  return (
    <Section title={t('gates')}>
      <p className="text-sm text-muted">{t('gateHelp')}</p>
      <ul className="grid gap-2 md:grid-cols-3" aria-label={t('gates')}>
        {(['customer', 'deposit', 'authorization'] as const).map((k) => (
          <li key={k} className="grid gap-1 rounded-md border border-line bg-surface p-3">
            <span className="font-semibold">{t(`gate.${k}`)}</span>
            <ToneBadge tone={tone[g[k]]}>{t(`gateState.${g[k]}`)}</ToneBadge>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Revise({ p, onClose }: { p: Purchase; onClose: () => void }) {
  const t = useTranslations('procurement.orders');
  const toast = useToast();
  const revise = useRevise(p);
  const existing = useQuery(purchaseLinesQuery(p.id));
  const [lines, setLines] = useState<Draft[] | null>(null);
  const shown =
    lines ??
    (existing.data?.items ?? []).map((l) => ({
      quote_line: l.quote_line ?? '',
      description: l.description,
      qty: String(l.qty),
      unit: l.unit,
      cost: l.cost,
    }));
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('reviseTitle')}
      facts={[
        { label: t('ref'), value: <Ref>{p.ref}</Ref> },
        { label: t('total'), value: <Money minor={p.total} /> },
        { label: t('revision', { n: p.revision }), value: p.revision },
        { label: 'v', value: p.version },
      ]}
      confirm={t('revise')}
      reason={{ label: t('reason'), required: true }}
      command={revise}
      input={(reason) => ({ lines: toLines(p.kind, shown), reason })}
      ready={complete(shown)}
      onDone={() => toast(t('revised'))}
    >
      <p className="text-sm text-muted">{t('reviseHelp', { who: t(`who.${p.kind}`) })}</p>
      <Lines kind={p.kind} lines={shown} onChange={setLines} />
    </Decision>
  );
}

export function OrderPage({ id }: { id: string }) {
  const t = useTranslations('procurement.orders');
  const roles = useSession().roles;
  const manager = readsManagerView(roles);
  const base = useQuery({ ...purchaseQuery(id), enabled: !manager });
  const view = useQuery({ ...managerViewQuery(id), enabled: manager });
  const query = manager ? view : base;
  return (
    <QueryView query={query as never} empty={t('empty')}>
      {(raw: unknown) => (
        <OrderView p={raw as Purchase & { lines?: OrderLine[] }} roles={roles} manager={manager} />
      )}
    </QueryView>
  );
}

function OrderView({
  p,
  roles,
  manager,
}: {
  p: Purchase & { lines?: OrderLine[] };
  roles: string[];
  manager: boolean;
}) {
  const word = useWord();
  const t = useTranslations('procurement.orders');
  const toast = useToast();
  const lines = useQuery({ ...purchaseLinesQuery(p.id), enabled: !manager });
  const authorize = useAuthorize(p);
  const order = useOrder(p);
  const cancel = useCancelPurchase(p);
  const close = useClosePurchase(p);
  const [acting, setActing] = useState<'authorize' | 'order' | 'revise' | 'cancel' | 'close' | null>(null);
  const refused = order.error instanceof ApiProblem ? order.error.fields : [];
  const shown: { description: string; qty: number; unit: string; cost: number }[] = manager
    ? (p.lines ?? [])
    : (lines.data?.items ?? []);
  const primary = mayAuthorize(roles, p.state) ? 'authorize' : mayOrder(roles, p.state) ? 'order' : null;
  const close_ = () => setActing(null);
  const facts = [
    { label: t('ref'), value: <Ref>{p.ref}</Ref> },
    { label: t('total'), value: <Money minor={p.total} /> },
    { label: t('revision', { n: p.revision }), value: p.revision },
    { label: 'v', value: p.version },
  ];
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={p.ref}
        subject={p.job ?? undefined}
        status={
          <>
            <StatusBadge entity="purchase" state={p.state} />
            <ToneBadge tone={p.kind === 'job' ? 'progress' : 'neutral'}>{t(`kinds.${p.kind}`)}</ToneBadge>
          </>
        }
        at={p.updated_at}
        primary={
          primary ? (
            <Button variant="primary" onClick={() => setActing(primary)}>
              {t(primary === 'order' ? 'order' : 'authorize')}
            </Button>
          ) : undefined
        }
        actions={[
          ...(mayRevise(roles, p.state)
            ? [{ id: 'revise', label: t('revise'), onSelect: () => setActing('revise') }]
            : []),
          ...(mayClose(roles, p.state)
            ? [{ id: 'close', label: t('close'), onSelect: () => setActing('close') }]
            : []),
          ...(mayCancelPurchase(roles, p.state)
            ? [{ id: 'cancel', label: t('cancel'), onSelect: () => setActing('cancel'), danger: true }]
            : []),
        ]}
      />
      {roles.includes('Proc') && ['ordered', 'partial', 'received'].includes(p.state) && (
        <Button asChild className="w-fit">
          <Link href={`/procurement/orders/${p.id}/movements` as Route}>{t('movements')}</Link>
        </Button>
      )}
      <Gates p={p} refused={refused} />
      <Section title={manager ? t('managerView') : t('lines')}>
        <Facts
          items={[
            { label: t('total'), value: <Money minor={p.total} /> },
            { label: t('revision', { n: p.revision }), value: p.revision },
          ]}
        />
        {shown.length === 0 ? (
          <p className="text-muted">{t('noLines')}</p>
        ) : (
          <ul className="grid gap-2">
            {shown.map((l, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
              >
                <span>
                  {l.description}{' '}
                  <span className="text-sm text-muted">
                    {l.qty} {l.unit}
                  </span>
                </span>
                <Money minor={l.cost} />
              </li>
            ))}
          </ul>
        )}
      </Section>
      {acting === 'authorize' && (
        <Decision
          open
          onOpenChange={(o) => !o && close_()}
          title={t('authorizeTitle')}
          facts={facts}
          confirm={t('authorize')}
          command={authorize}
          input={() => undefined}
          onDone={() => toast(t('authorized'))}
        >
          <p className="text-sm text-muted">{t('authorizeHelp')}</p>
        </Decision>
      )}
      {acting === 'order' && (
        <Decision
          open
          onOpenChange={(o) => !o && close_()}
          title={t('orderTitle')}
          facts={facts}
          confirm={t('order')}
          command={order}
          input={() => undefined}
          blocker={({ code, department }) =>
            `${gateWord(t, code, word)}${department ? ` · ${department}` : ''}`
          }
          onDone={() => toast(t('ordered'))}
        >
          <p className="text-sm text-muted">{t('orderHelp')}</p>
        </Decision>
      )}
      {acting === 'revise' && <Revise p={p} onClose={close_} />}
      {acting === 'cancel' && (
        <Decision
          open
          onOpenChange={(o) => !o && close_()}
          title={t('cancelTitle')}
          facts={facts}
          confirm={t('cancel')}
          danger
          reason={{ label: t('reason'), required: true }}
          command={cancel}
          input={(reason) => ({ reason })}
          onDone={() => toast(t('cancelled'))}
        />
      )}
      {acting === 'close' && (
        <Decision
          open
          onOpenChange={(o) => !o && close_()}
          title={t('closeTitle')}
          facts={facts}
          confirm={t('close')}
          reason={{ label: t('reason') }}
          command={close}
          input={(reason) => (reason.trim() ? { reason: reason.trim() } : {})}
          onDone={() => toast(t('closed'))}
        />
      )}
    </div>
  );
}
