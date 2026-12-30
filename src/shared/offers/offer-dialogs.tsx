'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PolicyPicker } from '@/shared/pickers/pickers';
import { DecimalInput, MoneyInput, Select } from '@/shared/ui/controls';
import { Money } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { useToast } from '@/shared/ui/toast';
import { type FeeOffer, componentsQuery, usePropose, usePublish, useReview } from './api';
import { ChargesEditor, type Row, rowsOk, toCharges } from './charges-editor';

export const Components = ({ offer }: { offer: string }) => {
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

/** `purposes` limits what can be proposed: the tow decision offers only the transport charge. */
export function Propose({
  request,
  onClose,
  purposes = ['initial', 'transport'],
}: {
  request: string;
  onClose: () => void;
  purposes?: ('initial' | 'transport')[];
}) {
  const t = useTranslations('fees');
  const toast = useToast();
  const requestVersion = useVersionOf(request, target.request);
  const propose = usePropose(request, requestVersion);
  const [purpose, setPurpose] = useState<'initial' | 'transport'>(purposes[0]!);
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
          options={purposes.map((p) => ({ value: p, label: t(`purposes.${p}`) }))}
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

export function Approve({ offer, onClose }: { offer: FeeOffer; onClose: () => void }) {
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

export function Publish({ offer, onClose }: { offer: FeeOffer; onClose: () => void }) {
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

/** The return dialog starts from the items as proposed, so Finance edits a copy and the proposal stays beside it. */
export function ReturnLoader({ offer, onClose }: { offer: FeeOffer; onClose: () => void }) {
  const components = useQuery(componentsQuery(offer.id));
  if (!components.data) return null;
  return <Return offer={offer} current={components.data.items} onClose={onClose} />;
}
