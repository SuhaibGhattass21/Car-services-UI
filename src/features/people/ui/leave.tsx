'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { formatDateTime } from '@/shared/lib/time';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type Leave, leaveRequestsQuery, shiftsQuery, staffListQuery, useDecideLeave } from '../api';
import { mayDecide, touchedShifts } from '../rules';

const states = ['pending', 'approved', 'rejected', 'cancelled'] as const;
const tone = { pending: 'waiting', approved: 'success', rejected: 'danger', cancelled: 'neutral' } as const;

function Decide({
  l,
  name,
  touched,
  decision,
  onClose,
}: {
  l: Leave;
  name: string;
  touched: { id: string; starts: string; ends: string }[];
  decision: 'approve' | 'reject';
  onClose: () => void;
}) {
  const t = useTranslations('people.leave');
  const locale = useLocale() as Locale;
  const toast = useToast();
  const decide = useDecideLeave(l);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(decision === 'approve' ? 'approveTitle' : 'rejectTitle')}
      facts={[
        { label: t('person'), value: name },
        { label: t('from'), value: formatDateTime(l.starts, locale) },
        { label: t('until'), value: formatDateTime(l.ends, locale) },
        { label: 'v', value: l.version },
      ]}
      confirm={t(decision)}
      danger={decision === 'reject'}
      reason={{
        label: t(decision === 'reject' ? 'reasonRequired' : 'reasonOptional'),
        required: decision === 'reject',
      }}
      command={decide}
      input={(reason) => ({ decision, ...(reason.trim() ? { reason: reason.trim() } : {}) })}
      onDone={() => toast(t(decision === 'approve' ? 'approved' : 'rejected'))}
    >
      {decision === 'approve' &&
        (touched.length > 0 ? (
          <div role="note" className="grid gap-1 rounded-md bg-waiting-bg p-3 text-sm text-waiting-fg">
            <p className="font-semibold">{t('reassign')}</p>
            <ul className="list-disc ps-5">
              {touched.map((s) => (
                <li key={s.id}>
                  {t('shift', { from: formatDateTime(s.starts, locale), to: formatDateTime(s.ends, locale) })}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-muted">{t('reassignNone')}</p>
        ))}
    </Decision>
  );
}

export function LeavePage() {
  const t = useTranslations('people.leave');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const [state, setState] = useState<Leave['state']>('pending');
  const list = useQuery(leaveRequestsQuery(state));
  const shifts = useQuery(shiftsQuery());
  const people = useQuery(staffListQuery(undefined, 'leave'));
  const [acting, setActing] = useState<{ l: Leave; decision: 'approve' | 'reject' } | null>(null);
  const nameOf = (id: string) => people.data?.items.find((p) => p.id === id)?.full_name ?? id.slice(0, 8);
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-bold">{t('title')}</h1>
      <p className="text-muted">{t('help')}</p>
      <Field label={t('state')}>
        <Select
          bare
          value={state}
          onChange={(s) => setState(s as Leave['state'])}
          options={states.map((s) => ({ value: s, label: t(`states.${s}`) }))}
        />
      </Field>
      <QueryView query={list} empty={t('empty')}>
        {(page) => (
          <ul className="grid gap-3">
            {page.items.map((l) => {
              const touched = touchedShifts(shifts.data?.items ?? [], l);
              return (
                <li key={l.id} className="grid gap-2 rounded-md border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{nameOf(l.staff)}</span>
                    <ToneBadge tone={tone[l.state]}>{t(`states.${l.state}`)}</ToneBadge>
                  </div>
                  <p className="text-sm text-muted">
                    {formatDateTime(l.starts, locale)} {'→'} {formatDateTime(l.ends, locale)} · {l.category}
                  </p>
                  {l.reason && (
                    <p className="text-sm">
                      {t('why')}: {l.reason}
                    </p>
                  )}
                  <div className="grid gap-1">
                    <span className="text-sm font-semibold">{t('touches')}</span>
                    {touched.length === 0 ? (
                      <span className="text-sm text-muted">{t('touchesNone')}</span>
                    ) : (
                      <ul className="grid gap-1 text-sm">
                        {touched.map((s) => (
                          <li key={s.id}>
                            {t('shift', {
                              from: formatDateTime(s.starts, locale),
                              to: formatDateTime(s.ends, locale),
                            })}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {mayDecide(roles) && l.state === 'pending' && (
                    <div className="flex gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setActing({ l, decision: 'approve' })}
                      >
                        {t('approve')}
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setActing({ l, decision: 'reject' })}>
                        {t('reject')}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </QueryView>
      {acting && (
        <Decide
          l={acting.l}
          name={nameOf(acting.l.staff)}
          touched={touchedShifts(shifts.data?.items ?? [], acting.l)}
          decision={acting.decision}
          onClose={() => setActing(null)}
        />
      )}
    </div>
  );
}
