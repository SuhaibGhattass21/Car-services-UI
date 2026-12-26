'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { hasRole } from '@/domain/roles';
import { useWord } from '@/shared/i18n/word';
import { Named } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, JobStage, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { Timeline } from '@/shared/ui/timeline';
import {
  type Request,
  conversionQuery,
  holdsQuery,
  requestItemsQuery,
  requestQuery,
  triageQuery,
} from '../api';
import { blockerOf, isMine, riskQuestions, stepFor } from '../rules';
import { ConfirmButton, useReview } from './review';
import { usePlates, VehicleCell } from '@/shared/pickers/vehicle-cell';

/** What the request waits for, who owns it, and what is in the way. Read from the state, the holds and the conversion check. */
function Waiting({ id, state }: { id: string; state: string }) {
  const word = useWord();
  const t = useTranslations('requests');
  const session = useSession();
  const canSeeConversion = hasRole(session, 'Ops', 'Finance');
  const conversion = useQuery({ ...conversionQuery(id), enabled: canSeeConversion });
  const holds = useQuery({ ...holdsQuery(id), enabled: hasRole(session, 'Ops', 'Finance') });
  const step = stepFor(state);
  const mine = isMine(step, session.roles);
  const blockers = conversion.data?.blockers ?? [];
  const open = (holds.data?.items ?? []).filter((h) => !h.cleared);
  return (
    <section
      aria-label={t('waiting')}
      className={
        mine
          ? 'grid gap-3 rounded-card border-2 border-action bg-accent-soft p-5'
          : 'grid gap-3 rounded-card border border-line bg-surface p-5'
      }
    >
      <h2 className="text-sm font-semibold text-muted">{`${t('waiting')} ${t(`owner.${step.owner}`)}`}</h2>
      <p className="text-xl font-semibold">{t(`step.${step.key}`)}</p>
      {mine && <ToneBadge tone="progress">{t('yourStep')}</ToneBadge>}
      {canSeeConversion && (state === 'fees' || state === 'held' || state === 'review') && (
        <div className="grid gap-1">
          <h3 className="text-sm font-semibold">{t('blockers')}</h3>
          {blockers.length === 0 ? (
            <p className="text-sm text-muted">{t('noBlockers')}</p>
          ) : (
            <ul className="grid gap-1">
              {blockers.map((b) => {
                const { code, department } = blockerOf(b);
                return (
                  <li key={b} className="text-sm">
                    {word(code)}
                    {department && (
                      <span className="text-muted">{` · ${t('owned', { department: word(department) })}`}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      {hasRole(session, 'Ops', 'Finance') && ['review', 'fees', 'held'].includes(state) && (
        <div>
          <Button asChild>
            <Link href={`/requests/${id}/fees` as Route}>{t('openFees')}</Link>
          </Button>
        </div>
      )}
      {open.length > 0 && (
        <div className="grid gap-1">
          <h3 className="text-sm font-semibold">{t('holds')}</h3>
          <ul className="grid gap-1">
            {open.map((h) => (
              <li key={h.id} className="rounded-md bg-surface p-3 text-sm">
                <span className="font-semibold">{h.reason}</span>
                <span className="block text-muted">{t('holdNext', { action: h.next_action })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function RequestPage({ id }: { id: string }) {
  const t = useTranslations('requests');
  const request = useQuery(requestQuery(id));
  return (
    <QueryView query={request} empty={t('empty')}>
      {(r) => <RequestBody r={r} />}
    </QueryView>
  );
}

function RequestBody({ r }: { r: Request }) {
  const t = useTranslations('requests');
  const q = useTranslations('intake.emergency');
  const id = r.id;
  const triage = useQuery(triageQuery(id));
  const items = useQuery(requestItemsQuery(id));
  const holds = useQuery(holdsQuery(id));
  const plates = usePlates();
  const risk = triage.data?.items[0];
  const review = useReview(r, risk);
  const session = useSession();
  const conversion = useQuery({
    ...conversionQuery(id),
    enabled: hasRole(session, 'Ops') && ['fees', 'held'].includes(r.state),
  });
  const canConfirm =
    hasRole(session, 'Ops') &&
    !!conversion.data &&
    conversion.data.blockers.length === 0 &&
    ['fees', 'held'].includes(r.state);
  const events = [
    { id: 'created', at: r.created_at, actor: r.contact_name, text: t('created') },
    ...(r.verified_at
      ? [
          {
            id: 'verified',
            at: r.verified_at,
            actor: t(`verification.${r.verification}`),
            text: t('verified'),
            tone: 'success' as const,
          },
        ]
      : []),
    ...(holds.data?.items ?? []).flatMap((h) => [
      {
        id: `${h.id}-open`,
        at: h.opened,
        actor: h.reason,
        text: t('holdOpened', { department: h.department }),
        tone: 'waiting' as const,
      },
      ...(h.cleared
        ? [
            {
              id: `${h.id}-clear`,
              at: h.cleared,
              actor: h.reason,
              text: t('holdCleared'),
              tone: 'success' as const,
            },
          ]
        : []),
    ]),
  ];
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={r.ref}
        subject={r.vehicle}
        status={
          <>
            <StatusBadge entity="request" state={r.state} />
            <ToneBadge tone={r.priority === 'emergency' ? 'waiting' : 'scheduled'}>
              {t(`priorities.${r.priority}`)}
            </ToneBadge>
          </>
        }
        hazard={r.hazard}
        at={r.created_at}
        primary={
          r.state === 'confirmed' ? (
            <Button asChild variant="primary">
              <Link href={'/jobs' as Route}>{t('openJob')}</Link>
            </Button>
          ) : canConfirm ? (
            <ConfirmButton request={r} />
          ) : (
            review.primary
          )
        }
        actions={review.actions}
      >
        {r.state === 'confirmed' && <JobStage job="confirmed" />}
      </RecordHeader>
      {review.note}
      <Waiting id={id} state={r.state} />
      <Section title={t('car')}>
        <Facts
          items={[
            { label: t('vehicle'), value: <VehicleCell id={r.vehicle} plates={plates} /> },
            { label: t('address'), value: r.address ?? <span className="text-muted">{t('noAddress')}</span> },
            { label: t('issue'), value: r.issue },
            { label: t('contact'), value: `${r.contact_name} · ${t(`verification.${r.verification}`)}` },
            { label: t('method'), value: t(`methods.${r.method}`) },
          ]}
        />
      </Section>
      <Section title={t('risk')}>
        {risk ? (
          <Facts
            items={[
              ...riskQuestions.map((k) => ({ label: t(`questions.${k}`), value: t(`answers.${risk[k]}`) })),
              { label: t('preference'), value: q(`preferences.${risk.preference}`) },
            ]}
          />
        ) : (
          <p className="text-muted">{t('noRisk')}</p>
        )}
      </Section>
      <Section title={t('services')}>
        <QueryView query={items} empty={t('noServices')}>
          {(page) => (
            <ul className="grid gap-2 md:grid-cols-2">
              {page.items.map((i) => (
                <li key={i.id} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                  <Named id={i.service} link={false} />
                  {i.detail && <span className="text-sm text-muted">{i.detail}</span>}
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Section>
      <Section title={t('history')}>
        <Timeline entries={events} />
      </Section>
      {review.dialogs}
    </div>
  );
}
