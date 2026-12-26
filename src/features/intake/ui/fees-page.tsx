'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Named } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Money, Ref } from '@/shared/ui/data';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { offersQuery } from '@/shared/offers/api';
import { Approve, Components, Propose, Publish, ReturnLoader } from '@/shared/offers/offer-dialogs';
import { requestQuery } from '../api';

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
                    { label: t('policy'), value: <Named id={cur.policy} /> },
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
