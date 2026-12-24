'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PolicyPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DecimalInput, MoneyInput, Select } from '@/shared/ui/controls';
import { Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type FeeOffer,
  componentsQuery,
  offersQuery,
  requestQuery,
  usePropose,
  usePublish,
  useReview,
} from '../api';
import { ChargesEditor, type Row, rowsOk, toCharges } from './charges-editor';

const Components = ({ offer }: { offer: string }) => {
  const t = useTranslations('fees');
  const query = useQuery(componentsQuery(offer));
  return (
    <QueryView query={query} empty={t('noItems')}>
      {(page) =>
        page.items.length === 0 ? (
          <p className="text-muted">{t('noItems')}</p>
        ) : (
          <ul className="grid gap-1">
            {page.items.map((c) => (
              <li
                key={c.id}
                className="flex justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2 text-sm"
              >
                <span>{c.description}</span>
                <Money minor={c.amount} />
              </li>
            ))}
          </ul>
        )
      }
    </QueryView>
  );
};

function Propose({ request, onClose }: { request: string; onClose: () => void }) {
  const t = useTranslations('fees');
  const toast = useToast();
  const propose = usePropose(request);
  const [purpose, setPurpose] = useState<'initial' | 'transport'>('initial');
  const [distance, setDistance] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [deposit, setDeposit] = useState<number | null>(null);
  const [policy, setPolicy] = useState<string | null>(null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('proposeTitle')}
      facts={[{ label: t('purpose'), value: t(`purposes.${purpose}`) }]}
      confirm={t('send')}
      command={propose}
      input={() => ({
        purpose,
        ...(distance ? { distance_km: Number(distance) } : {}),
        fees: toCharges(rows),
        deposit: deposit ?? 0,
        policy: policy!,
      })}
      ready={!!policy && deposit !== null && rowsOk(rows)}
      onDone={() => toast(t('proposed'))}
    >
      <Field label={t('purpose')} required>
        <Select
          bare
          value={purpose}
          onChange={(v) => setPurpose(v as 'initial')}
          options={(['initial', 'transport'] as const).map((p) => ({ value: p, label: t(`purposes.${p}`) }))}
        />
      </Field>
      <Field label={t('distance')}>
        <DecimalInput value={distance} onChange={setDistance} />
      </Field>
      <ChargesEditor rows={rows} onChange={setRows} />
      <Field label={t('depositAmount')} required>
        <MoneyInput value={deposit} onChange={setDeposit} />
      </Field>
      <Field label={t('policy')} required>
        <PolicyPicker value={policy} onChange={setPolicy} />
      </Field>
    </Decision>
  );
}

function Approve({ offer, onClose }: { offer: FeeOffer; onClose: () => void }) {
  const t = useTranslations('fees');
  const toast = useToast();
  const review = useReview(offer);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('approveTitle')}
      facts={[
        { label: t('total'), value: <Money minor={offer.fees} /> },
        { label: t('deposit'), value: <Money minor={offer.deposit} /> },
        { label: t('revision', { n: offer.revision }), value: offer.revision },
        { label: t('version'), value: offer.version },
      ]}
      confirm={t('approve')}
      command={review}
      input={() => ({ decision: 'approve' as const })}
      onDone={() => toast(t('approved'))}
    />
  );
}

function Return({
  offer,
  current,
  onClose,
}: {
  offer: FeeOffer;
  current: { description: string; amount: number }[];
  onClose: () => void;
}) {
  const t = useTranslations('fees');
  const toast = useToast();
  const review = useReview(offer);
  const [rows, setRows] = useState<Row[]>(
    current.map((c) => ({ description: c.description, amount: c.amount })),
  );
  const [deposit, setDeposit] = useState<number | null>(offer.deposit);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('returnTitle')}
      facts={[
        { label: t('proposedValues'), value: <Money minor={offer.fees} /> },
        { label: t('deposit'), value: <Money minor={offer.deposit} /> },
        { label: t('version'), value: offer.version },
      ]}
      confirm={t('returnIt')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={review}
      input={(reason) => ({
        decision: 'return' as const,
        charges: toCharges(rows),
        deposit: deposit ?? 0,
        reason,
      })}
      ready={rowsOk(rows) && deposit !== null}
      onDone={() => toast(t('returned'))}
    >
      <p className="text-sm text-muted">{t('returnHelp')}</p>
      <ChargesEditor rows={rows} onChange={setRows} />
      <Field label={t('depositAmount')} required>
        <MoneyInput value={deposit} onChange={setDeposit} />
      </Field>
    </Decision>
  );
}

function Publish({ offer, onClose }: { offer: FeeOffer; onClose: () => void }) {
  const t = useTranslations('fees');
  const toast = useToast();
  const publish = usePublish(offer);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('publishTitle')}
      facts={[
        { label: t('total'), value: offer.fees === 0 ? t('zero') : <Money minor={offer.fees} /> },
        { label: t('deposit'), value: <Money minor={offer.deposit} /> },
        { label: t('revision', { n: offer.revision }), value: offer.revision },
        { label: t('version'), value: offer.version },
      ]}
      confirm={t('publish')}
      command={publish}
      input={() => undefined}
      onDone={() => toast(t('published'))}
    >
      <p className="text-sm text-muted">{t('publishHelp')}</p>
    </Decision>
  );
}

export function FeesPage({ id }: { id: string }) {
  const t = useTranslations('fees');
  const roles = useSession().roles;
  const request = useQuery(requestQuery(id));
  // `select` keeps an empty list from being read as "nothing here": with no offer yet the page still offers to propose one.
  const offers = useQuery({ ...offersQuery(id), select: (p) => ({ list: p.items }) });
  const [dialog, setDialog] = useState<'propose' | 'approve' | 'return' | 'publish' | null>(null);
  const close = () => setDialog(null);
  const ops = roles.includes('Ops');
  const finance = roles.includes('Finance');
  return (
    <QueryView query={offers} empty={t('noOffers')}>
      {(page) => {
        const sorted = [...page.list].sort((a, b) => b.revision - a.revision);
        const cur = sorted[0];
        const before = sorted[1];
        return (
          <div className="grid gap-6">
            <RecordHeader
              heading="h1"
              reference={request.data ? t('for', { ref: request.data.ref }) : t('title')}
              status={cur && <StatusBadge entity="fee_offer" state={cur.state} />}
              primary={
                cur?.state === 'approved' && ops ? (
                  <Button variant="primary" onClick={() => setDialog('publish')}>
                    {t('publish')}
                  </Button>
                ) : cur?.state === 'draft' && finance ? (
                  <Button variant="primary" onClick={() => setDialog('approve')}>
                    {t('approve')}
                  </Button>
                ) : !cur && ops ? (
                  <Button variant="primary" onClick={() => setDialog('propose')}>
                    {t('propose')}
                  </Button>
                ) : undefined
              }
              actions={[
                ...(cur?.state === 'draft' && finance
                  ? [
                      {
                        id: 'return',
                        label: t('returnIt'),
                        onSelect: () => setDialog('return'),
                        danger: true,
                      },
                    ]
                  : []),
                ...(cur && ops
                  ? [{ id: 'propose', label: t('propose'), onSelect: () => setDialog('propose') }]
                  : []),
              ]}
            />
            <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
              {t('customerNote')}
            </p>
            {cur && (
              <p className="font-semibold">
                {cur.state === 'draft'
                  ? t('waitingReview')
                  : cur.state === 'approved'
                    ? t('waitingPublish')
                    : cur.state === 'published'
                      ? t('waitingCustomer')
                      : null}
              </p>
            )}
            {!cur && <p className="text-muted">{t('noOffers')}</p>}
            {cur && (
              <Section title={t('revision', { n: cur.revision })}>
                <Facts
                  items={[
                    { label: t('purpose'), value: t(`purposes.${cur.purpose}`) },
                    { label: t('total'), value: cur.fees === 0 ? t('zero') : <Money minor={cur.fees} /> },
                    { label: t('deposit'), value: <Money minor={cur.deposit} /> },
                    ...(cur.distance_km !== undefined
                      ? [{ label: t('distance'), value: <Ref>{String(cur.distance_km)}</Ref> }]
                      : []),
                    { label: t('policy'), value: <Ref>{cur.policy}</Ref> },
                    ...(cur.reason ? [{ label: t('reason'), value: cur.reason }] : []),
                  ]}
                />
                <Components offer={cur.id} />
              </Section>
            )}
            {cur && before && before.state === 'rejected' && (
              <Section title={t('proposedValues')}>
                <p className="text-sm text-muted">
                  {t('returnedValues')}: <Money minor={cur.fees} /> / {t('proposedValues')}:{' '}
                  <Money minor={before.fees} />
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="grid gap-1">
                    <h3 className="font-semibold">{t('proposedValues')}</h3>
                    <Components offer={before.id} />
                  </div>
                  <div className="grid gap-1">
                    <h3 className="font-semibold">{t('returnedValues')}</h3>
                    <Components offer={cur.id} />
                  </div>
                </div>
              </Section>
            )}
            <Section title={t('revisions')}>
              <ul className="grid gap-1">
                {sorted.map((o) => (
                  <li
                    key={o.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2 text-sm"
                  >
                    <span>{t('revision', { n: o.revision })}</span>
                    <span className="flex items-center gap-2">
                      {o.id === cur?.id && <ToneBadge tone="progress">{t('current')}</ToneBadge>}
                      <StatusBadge entity="fee_offer" state={o.state} />
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
            {dialog === 'propose' && <Propose request={id} onClose={close} />}
            {dialog === 'approve' && cur && <Approve offer={cur} onClose={close} />}
            {dialog === 'return' && cur && <ReturnLoader offer={cur} onClose={close} />}
            {dialog === 'publish' && cur && <Publish offer={cur} onClose={close} />}
          </div>
        );
      }}
    </QueryView>
  );
}

/** The return dialog starts from the items as proposed, so Finance edits a copy and the proposal stays beside it. */
function ReturnLoader({ offer, onClose }: { offer: FeeOffer; onClose: () => void }) {
  const components = useQuery(componentsQuery(offer.id));
  if (!components.data) return null;
  return <Return offer={offer} current={components.data.items} onClose={onClose} />;
}
