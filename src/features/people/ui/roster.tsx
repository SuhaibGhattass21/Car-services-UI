'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { dirOf, type Locale } from '@/shared/i18n/config';
import { Word } from '@/shared/i18n/word';
import { formatDate, cairoDayHour, cairoToUtc, utcToCairo } from '@/shared/lib/time';
import { Button } from '@/shared/ui/button';
import { DateInput, DateTimeInput, Select } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import { type Shift, leaveQuery, shiftsQuery, staffListQuery, useAddShift, useCancelShift } from '../api';
import { approvedLeaveOver, crossesMidnight, lengthHours, segment, shiftWeek, weekOf } from '../rules';

const dayBounds = (day: string) => {
  const next = new Date(new Date(`${day}T00:00:00Z`).getTime() + 86_400_000).toISOString().slice(0, 10);
  return { start: Date.parse(cairoToUtc(`${day}T00:00`)!), end: Date.parse(cairoToUtc(`${next}T00:00`)!) };
};
const dayOf = (iso: string) => cairoDayHour(iso).day;

function Plan({
  people,
  leave,
  onClose,
}: {
  people: { id: string; full_name: string }[];
  leave: Parameters<typeof approvedLeaveOver>[0];
  onClose: () => void;
}) {
  const t = useTranslations('people.roster');
  const toast = useToast();
  const add = useAddShift();
  const [staff, setStaff] = useState(people[0]?.id ?? '');
  const [starts, setStarts] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  const over = staff && starts && ends ? approvedLeaveOver(leave, staff, { starts, ends }) : undefined;
  const name = people.find((p) => p.id === staff)?.full_name ?? '';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('planTitle')}
      facts={[]}
      confirm={t('plan')}
      command={add}
      input={() => ({ staff, starts: starts!, ends: ends! })}
      ready={!!staff && !!starts && !!ends && !over}
      blocker={({ code }) => (code === 'on_leave' ? t('leaveOver', { name }) : <Word code={code} />)}
      onDone={() => toast(t('planned'))}
    >
      <Field label={t('staff')} required>
        <Select
          bare
          value={staff}
          onChange={setStaff}
          options={people.map((p) => ({ value: p.id, label: p.full_name }))}
        />
      </Field>
      <Field label={t('starts')} required>
        <DateTimeInput value={starts} onChange={setStarts} />
      </Field>
      <Field label={t('ends')} required>
        <DateTimeInput value={ends} onChange={setEnds} />
      </Field>
      {over && (
        <p role="alert" className="text-sm text-danger-fg">
          {t('leaveOver', { name })}
        </p>
      )}
    </Decision>
  );
}

function Cancel({ s, onClose }: { s: Shift; onClose: () => void }) {
  const t = useTranslations('people.roster');
  const toast = useToast();
  const cancel = useCancelShift(s);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('cancelTitle')}
      facts={[
        { label: t('starts'), value: utcToCairo(s.starts).replace('T', ' ') },
        { label: t('ends'), value: utcToCairo(s.ends).replace('T', ' ') },
        { label: 'v', value: s.version },
      ]}
      confirm={t('cancel')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={cancel}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('cancelled'))}
    >
      <p className="text-sm text-muted">{t('cancelHelp')}</p>
    </Decision>
  );
}

export function RosterPage() {
  const t = useTranslations('people.roster');
  const locale = useLocale() as Locale;
  const [anchor, setAnchor] = useState(cairoDayHour(new Date().toISOString()).day);
  const days = weekOf(anchor);
  const people = useQuery(staffListQuery(undefined, 'roster'));
  const shifts = useQuery(shiftsQuery());
  const leave = useQuery(leaveQuery());
  const [planning, setPlanning] = useState(false);
  const [ending, setEnding] = useState<Shift | null>(null);
  const bounds = days.map(dayBounds);
  const list = (people.data?.items ?? []).filter((p) => p.active);
  const approved = leave.data?.items ?? [];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <Button variant="primary" onClick={() => setPlanning(true)} disabled={list.length === 0}>
          {t('plan')}
        </Button>
      </div>
      <p className="text-muted">{t('help')}</p>
      <div className="flex flex-wrap items-end gap-3">
        <Button onClick={() => setAnchor(shiftWeek(anchor, -1))}>{t('previous')}</Button>
        <Field label={t('day')} filter>
          <DateInput value={anchor} onChange={(d) => d && setAnchor(d)} />
        </Field>
        <Button onClick={() => setAnchor(shiftWeek(anchor, 1))}>{t('next')}</Button>
      </div>
      {leave.isError && <p className="text-sm text-muted">{t('leaveDenied')}</p>}
      <QueryView query={people} empty={t('noPeople')}>
        {() => (
          <Section title={t('grid')}>
            <div dir={dirOf(locale)} className="overflow-x-auto" role="group" aria-label={t('grid')}>
              <div className="grid min-w-[44rem] gap-1">
                <div className="grid grid-cols-[9rem_repeat(7,1fr)] gap-1 text-sm font-semibold text-muted">
                  <span>{t('person')}</span>
                  {days.map((d) => (
                    <span key={d} className="text-center" dir="ltr">
                      {formatDate(`${d}T12:00:00Z`, locale)}
                    </span>
                  ))}
                </div>
                {list.map((p) => (
                  <div key={p.id} className="grid grid-cols-[9rem_repeat(7,1fr)] gap-1">
                    <span className="flex items-center text-sm font-semibold">{p.full_name}</span>
                    {days.map((d, i) => {
                      const b = bounds[i]!;
                      const mine = (shifts.data?.items ?? []).filter(
                        (s) => s.staff === p.id && s.state !== 'cancelled',
                      );
                      const away = approved.find((l) => l.staff === p.id && segment(l, b));
                      return (
                        <div
                          key={d}
                          className={`relative h-12 rounded-sm border border-line ${away ? 'hatched' : 'bg-sunken'}`}
                        >
                          {away && <span className="sr-only">{`${p.full_name} · ${t('onLeave')}`}</span>}
                          {mine.map((s) => {
                            const seg = segment(s, b);
                            if (!seg) return null;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                disabled={s.state === 'completed'}
                                aria-label={`${p.full_name} · ${crossesMidnight(s, dayOf) ? t('night') : t('shift')} · ${t('hours', { n: lengthHours(s) })}`}
                                onClick={() => setEnding(s)}
                                className="border-secondary absolute inset-y-1 min-w-6 overflow-hidden rounded-sm border bg-accent-soft px-1 text-xs font-semibold text-ink"
                                style={{ insetInlineStart: `${seg.start}%`, inlineSize: `${seg.span}%` }}
                              >
                                <span dir="ltr">{lengthHours(s)}</span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <p className="flex items-center gap-2 text-sm text-muted">
              <span className="hatched inline-block size-4 rounded-sm border border-line" aria-hidden />
              {t('leave')}
            </p>
          </Section>
        )}
      </QueryView>
      {planning && <Plan people={list} leave={approved} onClose={() => setPlanning(false)} />}
      {ending && <Cancel s={ending} onClose={() => setEnding(null)} />}
    </div>
  );
}
