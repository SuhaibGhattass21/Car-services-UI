'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { Word } from '@/shared/i18n/word';
import { formatDate } from '@/shared/lib/time';
import { Named, Pictured, useNames } from '@/shared/names/named';
import { PartnerPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, DecimalInput, MoneyInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Money } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { type Column, Queue, useQueueState } from '@/shared/ui/queue';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type PartRequest,
  offersQuery,
  openOrdersForPartsQuery,
  partRequestQuery,
  partRequestsQuery,
  useAddOffer,
  useAvailability,
  useCancelPart,
  useRequestPart,
} from '../api';
import { mayCancel, mayMark, maySource, mayRequest, stillValid } from '../rules';

const states = [
  'requested',
  'sourcing',
  'unavailable',
  'available',
  'ordered',
  'issued',
  'cancelled',
] as const;

function Request({ onClose }: { onClose: () => void }) {
  const t = useTranslations('procurement.parts');
  const toast = useToast();
  const request = useRequestPart();
  const orders = useQuery(openOrdersForPartsQuery());
  const [v, setV] = useState({
    work: '',
    description: '',
    unit: '',
    specification: '',
    condition: '',
    brand: '',
    notes: '',
  });
  const [qty, setQty] = useState('');
  const [needed, setNeeded] = useState<string | null>(null);
  const work = v.work || orders.data?.[0]?.id || '';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('request')}
      facts={[]}
      confirm={t('request')}
      command={request}
      input={() => ({
        work,
        description: v.description.trim(),
        qty: Number(qty),
        unit: v.unit.trim(),
        specification: v.specification.trim(),
        condition: v.condition.trim(),
        ...(v.brand.trim() ? { brand: v.brand.trim() } : {}),
        ...(v.notes.trim() ? { notes: v.notes.trim() } : {}),
        ...(needed ? { needed } : {}),
      })}
      ready={
        !!work &&
        !!v.description.trim() &&
        Number(qty) > 0 &&
        !!v.unit.trim() &&
        !!v.specification.trim() &&
        !!v.condition.trim()
      }
      onDone={() => toast(t('requested_done'))}
    >
      <p className="text-sm text-muted">{t('noBuy')}</p>
      <Field label={t('order')} required>
        <Select
          bare
          value={work}
          onChange={(x) => setV({ ...v, work: x })}
          options={(orders.data ?? []).map((o) => ({ value: o.id, label: `${o.ref} · ${o.scope}` }))}
        />
      </Field>
      <Field label={t('description')} required>
        <TextInput value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('qty')} required>
          <DecimalInput value={qty} onChange={setQty} />
        </Field>
        <Field label={t('unit')} required>
          <TextInput value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} />
        </Field>
      </div>
      <Field label={t('specification')} required>
        <TextArea value={v.specification} onChange={(e) => setV({ ...v, specification: e.target.value })} />
      </Field>
      <Field label={t('condition')} required>
        <TextInput value={v.condition} onChange={(e) => setV({ ...v, condition: e.target.value })} />
      </Field>
      <Field label={t('brand')}>
        <TextInput value={v.brand} onChange={(e) => setV({ ...v, brand: e.target.value })} />
      </Field>
      <Field label={t('needed')}>
        <DateTimeInput value={needed} onChange={setNeeded} />
      </Field>
      <Field label={t('notes')}>
        <TextArea value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
      </Field>
    </Decision>
  );
}

export function PartsPage() {
  const t = useTranslations('procurement.parts');
  const roles = useSession().roles;
  const state = useQueueState([
    { key: 'state', label: t('state'), options: states.map((s) => ({ value: s, label: t(`states.${s}`) })) },
  ]);
  const query = useQuery(
    partRequestsQuery(state.filters.state as PartRequest['state'] | undefined, state.key),
  );
  const [asking, setAsking] = useState(false);
  const columns: Column<PartRequest>[] = [
    { id: 'part', header: t('description'), cell: (p) => <Pictured id={p.id}>{p.description}</Pictured> },
    { id: 'qty', header: t('qty'), cell: (p) => `${p.qty} ${p.unit}` },
    { id: 'state', header: t('state'), cell: (p) => <StatusBadge entity="part_request" state={p.state} /> },
  ];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayRequest(roles) && (
          <Button variant="primary" onClick={() => setAsking(true)}>
            {t('request')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
        {t('noBuy')}
      </p>
      <Queue
        query={query}
        state={state}
        columns={columns}
        rowHref={(p) => `/procurement/parts/${p.id}`}
        label={t('table')}
        empty={t('empty')}
      />
      {asking && <Request onClose={() => setAsking(false)} />}
    </div>
  );
}

function Offers({
  part,
  chosen,
  onChoose,
}: {
  part: PartRequest;
  chosen: string;
  onChoose: (id: string) => void;
}) {
  const t = useTranslations('procurement.parts');
  const locale = useLocale() as Locale;
  const toast = useToast();
  const query = useQuery(offersQuery(part.id));
  const nameOf = useNames((query.data?.items ?? []).map((o) => o.provider));
  const add = useAddOffer(part.id);
  const [adding, setAdding] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [qty, setQty] = useState('');
  const [until, setUntil] = useState<string | null>(null);
  const [terms, setTerms] = useState('');
  return (
    <Section title={t('offers')} action={<Button onClick={() => setAdding(true)}>{t('addOffer')}</Button>}>
      <QueryView query={query} empty={t('noOffers')}>
        {(page) => (
          <table className="stack w-full text-start" aria-label={t('offers')}>
            <thead>
              <tr className="text-sm text-muted">
                <th className="p-2 text-start font-semibold">
                  <span className="sr-only">{t('choose')}</span>
                </th>
                <th className="p-2 text-start font-semibold">{t('provider')}</th>
                <th className="p-2 text-start font-semibold">{t('cost')}</th>
                <th className="p-2 text-start font-semibold">{t('available_')}</th>
                <th className="p-2 text-start font-semibold">{t('valid')}</th>
              </tr>
            </thead>
            <tbody>
              {page.items.map((o) => {
                const valid = stillValid(o, Date.now());
                return (
                  <tr key={o.id} className="border-t border-line">
                    <td className="p-2">
                      <input
                        type="radio"
                        className="size-6 accent-brand"
                        name="offer"
                        aria-label={`${t('choose')}: ${nameOf(o.provider)}`}
                        checked={chosen === o.id}
                        onChange={() => onChoose(o.id)}
                      />
                    </td>
                    <td data-label={t('provider')} className="p-2">
                      <Named id={o.provider} />
                    </td>
                    <td data-label={t('cost')} className="p-2">
                      <Money minor={o.cost} />
                    </td>
                    <td data-label={t('available_')} className="p-2">
                      {o.available}
                    </td>
                    <td data-label={t('valid')} className="p-2">
                      {o.valid_until ? formatDate(o.valid_until, locale) : '—'}{' '}
                      {!valid && <ToneBadge tone="danger">{t('expired')}</ToneBadge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </QueryView>
      {adding && (
        <Decision
          open
          onOpenChange={setAdding}
          title={t('addOffer')}
          facts={[{ label: t('description'), value: part.description }]}
          confirm={t('addOffer')}
          command={add}
          input={() => ({
            provider: provider!,
            cost: cost!,
            available: Number(qty),
            ...(until ? { valid_until: until } : {}),
            ...(terms.trim() ? { terms: terms.trim() } : {}),
          })}
          ready={!!provider && cost !== null && Number(qty) > 0}
          onDone={() => toast(t('offerAdded'))}
        >
          <Field label={t('provider')} required>
            <PartnerPicker value={provider} onChange={setProvider} />
          </Field>
          <Field label={t('cost')} required>
            <MoneyInput value={cost} onChange={setCost} />
          </Field>
          <Field label={t('available_')} required>
            <DecimalInput value={qty} onChange={setQty} />
          </Field>
          <Field label={t('valid')}>
            <DateTimeInput value={until} onChange={setUntil} />
          </Field>
          <Field label={t('terms')}>
            <TextInput value={terms} onChange={(e) => setTerms(e.target.value)} />
          </Field>
        </Decision>
      )}
    </Section>
  );
}

export function PartPage({ id }: { id: string }) {
  const t = useTranslations('procurement.parts');
  const toast = useToast();
  const roles = useSession().roles;
  const part = useQuery(partRequestQuery(id));
  const [acting, setActing] = useState<'available' | 'unavailable' | 'cancel' | null>(null);
  const [chosen, setChosen] = useState('');
  return (
    <QueryView query={part} empty={t('empty')}>
      {(p) => (
        <PartView
          p={p}
          roles={roles}
          acting={acting}
          setActing={setActing}
          chosen={chosen}
          setChosen={setChosen}
          toast={toast}
        />
      )}
    </QueryView>
  );
}

function PartView({
  p,
  roles,
  acting,
  setActing,
  chosen,
  setChosen,
  toast,
}: {
  p: PartRequest;
  roles: string[];
  acting: 'available' | 'unavailable' | 'cancel' | null;
  setActing: (a: 'available' | 'unavailable' | 'cancel' | null) => void;
  chosen: string;
  setChosen: (id: string) => void;
  toast: (m: string) => void;
}) {
  const t = useTranslations('procurement.parts');
  const mark = useAvailability(p);
  const cancel = useCancelPart(p);
  const source = maySource(roles);
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={p.description}
        subject={p.id}
        status={<StatusBadge entity="part_request" state={p.state} />}
        at={p.updated_at}
        primary={
          source && mayMark(p.state, 'available') ? (
            <Button variant="primary" onClick={() => setActing('available')}>
              {t('markAvailable')}
            </Button>
          ) : undefined
        }
        actions={[
          ...(source && mayMark(p.state, 'unavailable')
            ? [{ id: 'unavailable', label: t('markUnavailable'), onSelect: () => setActing('unavailable') }]
            : []),
          ...(mayCancel(p.state)
            ? [{ id: 'cancel', label: t('cancel'), onSelect: () => setActing('cancel'), danger: true }]
            : []),
        ]}
      />
      <Section title={t('title')}>
        <Facts
          items={[
            { label: t('qty'), value: `${p.qty} ${p.unit}` },
            { label: t('specification'), value: p.specification },
            { label: t('condition'), value: <Word code={p.condition} /> },
            ...(p.brand ? [{ label: t('brand'), value: p.brand }] : []),
            ...(p.notes ? [{ label: t('notes'), value: p.notes }] : []),
          ]}
        />
        <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
          {t('noBuy')}
        </p>
        {!source && <p className="text-sm text-muted">{t('technicianNote')}</p>}
      </Section>
      {source && <Offers part={p} chosen={chosen} onChoose={setChosen} />}
      {(acting === 'available' || acting === 'unavailable') && (
        <Decision
          open
          onOpenChange={(o) => !o && setActing(null)}
          title={t(acting === 'available' ? 'availableTitle' : 'unavailableTitle')}
          facts={[
            { label: t('description'), value: p.description },
            { label: t('qty'), value: `${p.qty} ${p.unit}` },
            { label: 'v', value: p.version },
          ]}
          confirm={t(acting === 'available' ? 'markAvailable' : 'markUnavailable')}
          danger={acting === 'unavailable'}
          command={mark}
          input={() => ({ state: acting, ...(acting === 'available' && chosen ? { offer: chosen } : {}) })}
          onDone={() => toast(t('marked'))}
        >
          <p className="text-sm text-muted">
            {t(acting === 'available' ? 'availableHelp' : 'unavailableHelp')}
          </p>
        </Decision>
      )}
      {acting === 'cancel' && (
        <Decision
          open
          onOpenChange={(o) => !o && setActing(null)}
          title={t('cancelTitle')}
          facts={[{ label: 'v', value: p.version }]}
          confirm={t('cancel')}
          danger
          reason={{ label: t('reason'), required: true }}
          command={cancel}
          input={(reason) => ({ reason })}
          onDone={() => toast(t('cancelled_done'))}
        />
      )}
    </div>
  );
}
