'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { formatDate } from '@/shared/lib/time';
import { Named } from '@/shared/names/named';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/controls';
import { Money } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type CashBatch, cashBatchesQuery, useSettleBatch } from '../api';
import { mayDispute, maySettleBatch, needsExplanation } from '../rules';

const states = ['submitted', 'disputed', 'settled'] as const;
const tone = { submitted: 'waiting', disputed: 'danger', settled: 'success' } as const;

function Act({ b, which, onClose }: { b: CashBatch; which: 'settle' | 'dispute'; onClose: () => void }) {
  const t = useTranslations('invoices.cash');
  const toast = useToast();
  const settle = useSettleBatch(b);
  const must = which === 'dispute' || needsExplanation(b);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(which === 'settle' ? 'settleTitle' : 'disputeTitle')}
      facts={[
        { label: t('day'), value: b.day },
        { label: t('expected'), value: <Money minor={b.expected} /> },
        { label: t('actual'), value: <Money minor={b.actual} /> },
        { label: t('variance'), value: <Money minor={b.variance} /> },
        { label: 'v', value: b.version },
      ]}
      confirm={t(which)}
      danger={which === 'dispute'}
      reason={{
        label: t(
          which === 'dispute' ? 'reasonDispute' : needsExplanation(b) ? 'reasonExplain' : 'reasonOptional',
        ),
        required: must,
      }}
      command={settle}
      input={(reason) => ({ decision: which, ...(reason.trim() ? { reason: reason.trim() } : {}) })}
      onDone={() => toast(t(which === 'settle' ? 'settled' : 'disputed'))}
    >
      {which === 'settle' && <p className="text-sm text-muted">{t('settleHelp')}</p>}
      {which === 'settle' && needsExplanation(b) && (
        <p role="note" className="text-sm font-semibold text-danger-fg">
          {t('needsWhy')}
        </p>
      )}
    </Decision>
  );
}

export function CashPage() {
  const t = useTranslations('invoices.cash');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const [state, setState] = useState<CashBatch['state']>('submitted');
  const query = useQuery(cashBatchesQuery(state));
  const [acting, setActing] = useState<{ b: CashBatch; which: 'settle' | 'dispute' } | null>(null);
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Field label={t('state')} filter>
        <Select
          bare
          value={state}
          onChange={(s) => setState(s as CashBatch['state'])}
          options={states.map((s) => ({ value: s, label: t(`states.${s}`) }))}
        />
      </Field>
      <QueryView query={query} empty={t('empty')}>
        {(page) => (
          <ul className="grid gap-3">
            {page.items.map((b) => (
              <li key={b.id} className="grid gap-3 rounded-md border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold">
                    <Named id={b.agent} /> · {formatDate(`${b.day}T12:00:00Z`, locale)}
                  </span>
                  <ToneBadge tone={tone[b.state]}>{t(`states.${b.state}`)}</ToneBadge>
                </div>
                <dl className="grid gap-2 md:grid-cols-3">
                  <div>
                    <dt className="text-sm text-muted">{t('expected')}</dt>
                    <dd>
                      <Money minor={b.expected} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">{t('actual')}</dt>
                    <dd>
                      <Money minor={b.actual} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">{t('variance')}</dt>
                    <dd className="font-semibold">
                      {b.variance === 0 ? t('same') : <Money minor={b.variance} />}
                    </dd>
                  </div>
                </dl>
                {b.reason && (
                  <p className="text-sm text-muted">{t('reasonFromAgent', { reason: b.reason })}</p>
                )}
                <div className="flex gap-2">
                  {maySettleBatch(roles, b.state) && (
                    <Button variant="primary" size="sm" onClick={() => setActing({ b, which: 'settle' })}>
                      {t('settle')}
                    </Button>
                  )}
                  {mayDispute(roles, b.state) && (
                    <Button variant="danger" size="sm" onClick={() => setActing({ b, which: 'dispute' })}>
                      {t('dispute')}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {acting && <Act b={acting.b} which={acting.which} onClose={() => setActing(null)} />}
    </div>
  );
}
