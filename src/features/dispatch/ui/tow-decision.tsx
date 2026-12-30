'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { type FeeOffer, offersQuery } from '@/shared/offers/api';
import { Approve, Components, Propose, Publish, ReturnLoader } from '@/shared/offers/offer-dialogs';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { TextInput } from '@/shared/ui/controls';
import { Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { jobByIdQuery, useTowDecision } from '../api';

/** Two lines, never one: the tow and the repair are separate agreements (R-09). */
function Lines({ towAgreed }: { towAgreed: boolean }) {
  const t = useTranslations('tow');
  return (
    <Section title={t('lines')}>
      <dl className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-1 rounded-md border border-line bg-surface p-3">
          <dt className="font-semibold">{t('towLine')}</dt>
          <dd>
            <ToneBadge tone={towAgreed ? 'success' : 'waiting'}>{towAgreed ? t('yes') : t('no')}</ToneBadge>
          </dd>
        </div>
        <div className="grid gap-1 rounded-md border border-line bg-surface p-3">
          <dt className="font-semibold">{t('repairLine')}</dt>
          <dd className="text-sm text-muted">{t('repairNote')}</dd>
        </div>
      </dl>
    </Section>
  );
}

function Decide({ report, onClose }: { report: string; onClose: () => void }) {
  const t = useTranslations('tow');
  const toast = useToast();
  const reportVersion = useVersionOf(report, target.fieldReport);
  const decide = useTowDecision(report, reportVersion);
  const [approve, setApprove] = useState(true);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(approve ? 'decisionTitle' : 'rejectTitle')}
      facts={[{ label: t('reportId'), value: <Ref>{report}</Ref> }]}
      confirm={t(approve ? 'approve' : 'reject')}
      danger={!approve}
      reason={{ label: t('reason'), required: true }}
      command={decide}
      input={(reason) => ({ decision: approve ? ('approve' as const) : ('reject' as const), reason })}
      onDone={() => toast(t('decided'))}
    >
      <div className="flex gap-2" role="group" aria-label={t('decide')}>
        <Button
          aria-pressed={approve}
          variant={approve ? 'primary' : 'secondary'}
          onClick={() => setApprove(true)}
        >
          {t('approve')}
        </Button>
        <Button
          aria-pressed={!approve}
          variant={!approve ? 'danger' : 'secondary'}
          onClick={() => setApprove(false)}
        >
          {t('reject')}
        </Button>
      </div>
      {approve && <p className="text-sm text-muted">{t('approveHelp')}</p>}
    </Decision>
  );
}

export function TowDecision({ jobId }: { jobId: string }) {
  const t = useTranslations('tow');
  const roles = useSession().roles;
  const ops = roles.includes('Ops');
  const finance = roles.includes('Finance');
  const job = useQuery(jobByIdQuery(jobId));
  const request = job.data?.request;
  const offers = useQuery({ ...offersQuery(request ?? ''), enabled: !!request });
  const [typed, setTyped] = useState('');
  const [report, setReport] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'decide' | 'propose' | 'approve' | 'return' | 'publish' | null>(null);
  const close = () => setDialog(null);
  const transport = (offers.data?.items ?? [])
    .filter((o) => o.purpose === 'transport')
    .sort((a, b) => b.revision - a.revision);
  const cur: FeeOffer | undefined = transport[0];
  const towAgreed = transport.some((o) => o.state === 'accepted');
  return (
    <QueryView query={job} empty={t('noReport')}>
      {(j) => (
        <div className="grid gap-6">
          <header className="grid gap-1">
            <h2 className="text-3xl font-bold">{t('title')}</h2>
            <p className="text-muted">{t('for', { ref: j.ref })}</p>
          </header>
          <Section title={t('recommendation')}>
            {report ? (
              <div className="flex flex-wrap items-center gap-3">
                <Ref>{report}</Ref>
                {ops && (
                  <Button variant="primary" onClick={() => setDialog('decide')}>
                    {t('decide')}
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-3">
                <p role="status" className="rounded-md bg-waiting-bg p-3 font-semibold text-waiting-fg">
                  {t('noReport')}
                </p>
                <p className="text-sm text-muted">{t('noReportHelp')}</p>
                {ops && (
                  <div className="flex flex-wrap items-end gap-3">
                    <Field label={t('reportId')}>
                      <TextInput dir="ltr" value={typed} onChange={(e) => setTyped(e.target.value)} />
                    </Field>
                    <Button disabled={!typed.trim()} onClick={() => setReport(typed.trim())}>
                      {t('useReport')}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Section>
          <Lines towAgreed={towAgreed} />
          <Section
            title={t('transport')}
            action={
              ops && !cur ? (
                <Button size="sm" variant="primary" onClick={() => setDialog('propose')}>
                  {t('propose')}
                </Button>
              ) : undefined
            }
          >
            <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
              {t('customerNote')}
            </p>
            {!cur ? (
              <p className="text-muted">{t('noTransport')}</p>
            ) : (
              <div className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-3">
                    <StatusBadge entity="fee_offer" state={cur.state} /> <Money minor={cur.fees} /> ·{' '}
                    {t('deposit')} <Money minor={cur.deposit} />
                  </span>
                  <span className="flex gap-2">
                    {cur.state === 'draft' && finance && (
                      <>
                        <Button variant="primary" onClick={() => setDialog('approve')}>
                          {t('approveOffer')}
                        </Button>
                        <Button onClick={() => setDialog('return')}>{t('returnIt')}</Button>
                      </>
                    )}
                    {cur.state === 'approved' && ops && (
                      <Button variant="primary" onClick={() => setDialog('publish')}>
                        {t('publish')}
                      </Button>
                    )}
                  </span>
                </div>
                <p className="text-sm font-semibold">
                  {cur.state === 'draft'
                    ? t('waitingReview')
                    : cur.state === 'approved'
                      ? t('waitingPublish')
                      : cur.state === 'published'
                        ? t('waitingCustomer')
                        : cur.state === 'accepted'
                          ? t('agreed')
                          : null}
                </p>
                <Components offer={cur.id} />
              </div>
            )}
          </Section>
          {dialog === 'decide' && report && <Decide report={report} onClose={close} />}
          {dialog === 'propose' && request && (
            <Propose request={request} purposes={['transport']} onClose={close} />
          )}
          {dialog === 'approve' && cur && <Approve offer={cur} onClose={close} />}
          {dialog === 'return' && cur && <ReturnLoader offer={cur} onClose={close} />}
          {dialog === 'publish' && cur && <Publish offer={cur} onClose={close} />}
        </div>
      )}
    </QueryView>
  );
}
