'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useProblemText } from '@/shared/i18n/problem';
import type { Locale } from '@/shared/i18n/config';
import { formatDateTime } from '@/shared/lib/time';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type Attendance, attendanceQuery, shiftsQuery, staffListQuery, useReview } from '../api';
import { complete, mayReview, minutesBetween, tally } from '../rules';

const states = ['open', 'submitted', 'approved', 'returned'] as const;

export function AttendancePage() {
  const t = useTranslations('people.attendance');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const toast = useToast();
  const why = useProblemText();
  const [state, setState] = useState<Attendance['state']>('submitted');
  const list = useQuery(attendanceQuery(state));
  const shifts = useQuery(shiftsQuery());
  const people = useQuery(staffListQuery(undefined, 'attendance'));
  const review = useReview();
  const [picked, setPicked] = useState<string[]>([]);
  const [result, setResult] = useState<ReturnType<typeof tally> | null>(null);
  const [returning, setReturning] = useState<Attendance | null>(null);
  const may = mayReview(roles);
  const shiftOf = (a: Attendance) => shifts.data?.items.find((s) => s.id === a.shift);
  const nameOf = (a: Attendance) =>
    people.data?.items.find((p) => p.id === shiftOf(a)?.staff)?.full_name ?? a.id.slice(0, 8);
  const toggle = (id: string, on: boolean) =>
    setPicked(on ? [...picked, id] : picked.filter((x) => x !== id));

  /** One command each, one after the other. A refused one is named and left alone: nothing is retried. */
  async function approveSelected(items: Attendance[]) {
    const out: { name: string; ok: boolean; why?: string }[] = [];
    for (const a of items.filter((x) => picked.includes(x.id))) {
      try {
        await review.mutateAsync({ id: a.id, version: a.version, decision: 'approve' });
        out.push({ name: nameOf(a), ok: true });
      } catch (e) {
        out.push({ name: nameOf(a), ok: false, why: why(e) });
      }
    }
    setPicked([]);
    setResult(tally(out));
    toast(t('reviewDone'));
  }

  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Field label={t('state')} filter>
        <Select
          bare
          value={state}
          onChange={(s) => {
            setState(s as Attendance['state']);
            setPicked([]);
          }}
          options={states.map((s) => ({ value: s, label: t(`states.${s}`) }))}
        />
      </Field>
      {result && (
        <div role="status" className="grid gap-1 rounded-md bg-accent-soft p-3 text-sm">
          {result.approved.length > 0 && <p>{t('approved', { names: result.approved.join(', ') })}</p>}
          {result.failed.length > 0 && (
            <p role="alert">
              {t('failed', { list: result.failed.map((f) => `${f.name} (${f.why})`).join(', ') })}
            </p>
          )}
        </div>
      )}
      <QueryView query={list} empty={t('empty')}>
        {(page) => (
          <div className="grid gap-3">
            {may && state === 'submitted' && (
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => setPicked(page.items.filter(complete).map((a) => a.id))}>
                  {t('selectAll')}
                </Button>
                <Button onClick={() => setPicked([])}>{t('clear')}</Button>
                <Button
                  variant="primary"
                  disabled={picked.length === 0}
                  busy={review.isPending}
                  onClick={() => void approveSelected(page.items)}
                >
                  {t('approveSelected')}
                </Button>
                <span className="text-sm text-muted">{t('selected', { n: picked.length })}</span>
              </div>
            )}
            <div className="overflow-x-auto rounded-card border border-line bg-surface p-2 shadow-card">
              <table className="stack w-full text-start" aria-label={t('title')}>
                <thead>
                  <tr className="text-sm text-muted">
                    <th className="p-2 text-start font-semibold">
                      <span className="sr-only">{t('select', { name: '' })}</span>
                    </th>
                    <th className="p-2 text-start font-semibold">{t('person')}</th>
                    <th className="p-2 text-start font-semibold">{t('planned')}</th>
                    <th className="p-2 text-start font-semibold">{t('actual')}</th>
                    <th className="p-2 text-start font-semibold">{t('diff')}</th>
                    <th className="p-2 text-start font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {page.items.map((a) => {
                    const s = shiftOf(a);
                    return (
                      <tr key={a.id} className="border-t border-line align-top">
                        <td className="p-2">
                          {may && state === 'submitted' && (
                            <Checkbox
                              hideLabel
                              label={t('select', { name: nameOf(a) })}

                              checked={picked.includes(a.id)}
                              onChange={(on) => toggle(a.id, on)}
                            />
                          )}
                        </td>
                        <th data-label={t('person')} scope="row" className="p-2 text-start font-semibold">
                          {nameOf(a)}
                          <span className="block">
                            <StatusBadge entity="attendance" state={a.state} />
                          </span>
                        </th>
                        <td data-label={t('planned')} className="p-2 text-sm">
                          {s ? (
                            <>
                              {formatDateTime(s.starts, locale)}
                              <br />
                              {formatDateTime(s.ends, locale)}
                            </>
                          ) : (
                            t('noShift')
                          )}
                        </td>
                        <td data-label={t('actual')} className="p-2 text-sm">
                          {formatDateTime(a.check_in, locale)}
                          <br />
                          {a.check_out ? formatDateTime(a.check_out, locale) : t('stillOpen')}
                        </td>
                        <td data-label={t('diff')} className="p-2 text-sm" dir="ltr">
                          {s ? (
                            <>
                              {t('minutes', { n: minutesBetween(s.starts, a.check_in) })}
                              <br />
                              {a.check_out ? t('minutes', { n: minutesBetween(s.ends, a.check_out) }) : '—'}
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="p-2">
                          {may && a.state === 'submitted' && (
                            <Button size="sm" onClick={() => setReturning(a)}>
                              {t('return')}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </QueryView>
      {returning && (
        <Decision
          open
          onOpenChange={(o) => !o && setReturning(null)}
          title={t('returnTitle')}
          facts={[
            { label: t('person'), value: nameOf(returning) },
            { label: 'v', value: returning.version },
          ]}
          confirm={t('return')}
          danger
          reason={{ label: t('reason'), required: true }}
          command={review}
          input={(r) => ({
            id: returning.id,
            version: returning.version,
            decision: 'return' as const,
            reason: r,
          })}
          onDone={() => toast(t('returned'))}
        />
      )}
    </div>
  );
}
