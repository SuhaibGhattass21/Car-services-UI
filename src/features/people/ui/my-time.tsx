'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { CarLine } from '@/shared/brand/loader';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import type { Locale } from '@/shared/i18n/config';
import { formatDateTime } from '@/shared/lib/time';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  myAttendanceQuery,
  myLeaveQuery,
  myRosterQuery,
  myTrainingQuery,
  useCheckIn,
  useCheckOut,
  useCompleteTraining,
  useCorrect,
  useRequestLeave,
  useWithdraw,
} from '../api';
import { checkAction, clockOffset, currentShift, isReturned, serverNow } from '../rules';

const tone = { pending: 'waiting', approved: 'success', rejected: 'danger', cancelled: 'neutral' } as const;
type Attendance = {
  id: string;
  version: number;
  shift: string;
  check_in: string;
  check_out?: string | null;
  state: string;
};

function Correct({ a, onClose }: { a: Attendance; onClose: () => void }) {
  const t = useTranslations('me');
  const toast = useToast();
  const correct = useCorrect(a);
  const [inn, setIn] = useState<string | null>(a.check_in);
  const [out, setOut] = useState<string | null>(a.check_out ?? null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('correctTitle')}
      facts={[{ label: 'v', value: a.version }]}
      confirm={t('correct')}
      reason={{ label: t('reason'), required: true }}
      command={correct}
      input={(reason) => ({ check_in: inn!, check_out: out!, reason })}
      ready={!!inn && !!out}
      onDone={() => toast(t('corrected'))}
    >
      <Field label={t('checkInAt')} required>
        <DateTimeInput value={inn} onChange={setIn} />
      </Field>
      <Field label={t('checkOutAt')} required>
        <DateTimeInput value={out} onChange={setOut} />
      </Field>
    </Decision>
  );
}

function Ask({ onClose }: { onClose: () => void }) {
  const t = useTranslations('me');
  const toast = useToast();
  const session = useSession();
  const ask = useRequestLeave();
  const [starts, setStarts] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  const [v, setV] = useState({ category: '', reason: '' });
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('askTitle')}
      facts={[]}
      confirm={t('ask')}
      command={ask}
      input={() => ({
        staff: session.actor_id,
        starts: starts!,
        ends: ends!,
        category: v.category.trim(),
        ...(v.reason.trim() ? { reason: v.reason.trim() } : {}),
      })}
      ready={!!starts && !!ends && !!v.category.trim()}
      onDone={() => toast(t('asked'))}
    >
      <p className="text-sm text-muted">{t('staffNote')}</p>
      <Field label={t('from')} required>
        <DateTimeInput value={starts} onChange={setStarts} />
      </Field>
      <Field label={t('until')} required>
        <DateTimeInput value={ends} onChange={setEnds} />
      </Field>
      <Field label={t('category')} hint={t('categoryHelp')} required>
        <TextInput value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })} />
      </Field>
      <Field label={t('why')}>
        <TextInput value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
      </Field>
    </Decision>
  );
}

function Withdraw({ l, onClose }: { l: { id: string; version: number }; onClose: () => void }) {
  const t = useTranslations('me');
  const toast = useToast();
  const withdraw = useWithdraw(l);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('withdrawTitle')}
      facts={[{ label: 'v', value: l.version }]}
      confirm={t('withdraw')}
      reason={{ label: t('reason'), required: true }}
      command={withdraw}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('withdrawn'))}
    />
  );
}

function Finish({
  tr,
  onClose,
}: {
  tr: { id: string; version: number; skill: string };
  onClose: () => void;
}) {
  const t = useTranslations('me');
  const toast = useToast();
  const complete = useCompleteTraining(tr);
  const [at, setAt] = useState<string | null>(new Date().toISOString());
  const [proof, setProof] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('completeTitle')}
      facts={[
        { label: t('training'), value: tr.skill },
        { label: 'v', value: tr.version },
      ]}
      confirm={t('complete')}
      command={complete}
      input={() => ({ completed: at!, ...(proof[0] ? { proof: proof[0] } : {}) })}
      ready={!!at && !busy}
      onDone={() => toast(t('trainingDone'))}
    >
      <Field label={t('completedAt')} required>
        <DateTimeInput value={at} onChange={setAt} />
      </Field>
      <div className="grid gap-1">
        <span className="text-sm font-semibold">{t('proof')}</span>
        <EvidencePicker
          label={t('proof')}
          purpose="training_proof"
          target={tr.id}
          value={proof}
          onChange={setProof}
          onBusyChange={setBusy}
        />
      </div>
    </Decision>
  );
}

export function MyTimePage() {
  const t = useTranslations('me');
  const locale = useLocale() as Locale;
  const [week] = useState(() => {
    const now = Date.now();
    return {
      starts: new Date(now - 86_400_000).toISOString(),
      ends: new Date(now + 7 * 86_400_000).toISOString(),
    };
  });
  const roster = useQuery(myRosterQuery(week.starts, week.ends));
  const attendance = useQuery(myAttendanceQuery());
  const training = useQuery(myTrainingQuery());
  const leave = useQuery(myLeaveQuery());
  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  const [drawn, setDrawn] = useState<string | null>(null);
  const [deviceNow, setDeviceNow] = useState(() => Date.now());
  const [correcting, setCorrecting] = useState<Attendance | null>(null);
  const [asking, setAsking] = useState(false);
  const [withdrawing, setWithdrawing] = useState<{ id: string; version: number } | null>(null);
  const [finishing, setFinishing] = useState<{ id: string; version: number; skill: string } | null>(null);
  useEffect(() => {
    const id = setInterval(() => setDeviceNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const offset = roster.data ? clockOffset(roster.data) : 0;
  const now = serverNow(offset, Math.max(deviceNow, roster.data?.deviceMs ?? 0));
  const records = ((attendance.data as { items?: Attendance[] } | Attendance[] | undefined) ?? []) as
    Attendance[] | { items?: Attendance[] };
  const mineAttendance: Attendance[] = Array.isArray(records) ? records : (records.items ?? []);
  const shifts = roster.data?.items ?? [];
  const shift = currentShift(shifts, now);
  const open = mineAttendance.find((a) => !a.check_out && a.state === 'open');
  const action = checkAction(shift, open);
  const press = () => {
    if (!action) return;
    const run = action.kind === 'check-in' ? checkIn : checkOut;
    run.mutate(
      { id: action.id, version: action.version },
      {
        onSuccess: () =>
          setDrawn(formatDateTime(new Date(serverNow(offset, Date.now())).toISOString(), locale)),
      },
    );
  };
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <QueryView query={roster} empty={t('noWeek')}>
        {() => (
          <Section title={t('today')}>
            <p className="text-sm text-muted">
              {t('serverTime', { time: formatDateTime(new Date(now).toISOString(), locale) })}
            </p>
            {shift ? (
              <p className="font-semibold">
                {t('shiftLine', {
                  from: formatDateTime(shift.starts, locale),
                  to: formatDateTime(shift.ends, locale),
                })}
              </p>
            ) : (
              <p className="text-muted">{t('noShift')}</p>
            )}
            {action && (
              <div className="grid gap-2">
                <Button
                  variant="primary"
                  className="w-full md:w-fit"
                  busy={checkIn.isPending || checkOut.isPending}
                  onClick={press}
                >
                  {t(action.kind === 'check-in' ? 'checkIn' : 'checkOut')}
                </Button>
              </div>
            )}
            {drawn && (
              <p role="status" className="flex items-center gap-2 text-sm font-semibold">
                <CarLine once className="text-secondary w-10" />
                {t('checkedIn', { time: drawn })}
              </p>
            )}
          </Section>
        )}
      </QueryView>
      <Section title={t('week')}>
        {shifts.length === 0 ? (
          <p className="text-muted">{t('noWeek')}</p>
        ) : (
          <ul className="grid gap-2">
            {shifts.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface p-3"
              >
                <span>
                  {t('shiftLine', {
                    from: formatDateTime(s.starts, locale),
                    to: formatDateTime(s.ends, locale),
                  })}
                </span>
                <StatusBadge entity="shift" state={s.state as 'planned'} />
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title={t('attendance')}>
        {mineAttendance.length === 0 ? (
          <p className="text-muted">{t('noAttendance')}</p>
        ) : (
          <ul className="grid gap-2">
            {mineAttendance.map((a) => (
              <li key={a.id} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                <span className="flex items-center justify-between gap-2">
                  <span>
                    {formatDateTime(a.check_in, locale)}
                    {a.check_out ? ` → ${formatDateTime(a.check_out, locale)}` : ''}
                  </span>
                  <StatusBadge entity="attendance" state={a.state as 'open'} />
                </span>
                {isReturned(a) && (
                  <>
                    <p className="text-sm">{t('returnedNote')}</p>
                    <div>
                      <Button size="sm" onClick={() => setCorrecting(a)}>
                        {t('correct')}
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title={t('leave')} action={<Button onClick={() => setAsking(true)}>{t('ask')}</Button>}>
        <QueryView query={leave} empty={t('noLeave')}>
          {(page) => (
            <ul className="grid gap-2">
              {page.items.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface p-3"
                >
                  <span>
                    {formatDateTime(l.starts, locale)} {'→'} {formatDateTime(l.ends, locale)} · {l.category}
                  </span>
                  <span className="flex items-center gap-2">
                    <ToneBadge tone={tone[l.state]}>{t(`states.${l.state}`)}</ToneBadge>
                    {l.state === 'pending' && (
                      <Button size="sm" onClick={() => setWithdrawing(l)}>
                        {t('withdraw')}
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Section>
      <Section title={t('training')}>
        <QueryView query={training} empty={t('noTraining')}>
          {(page) => {
            const list = (Array.isArray(page) ? page : ((page as { items?: unknown[] }).items ?? [])) as {
              id: string;
              version: number;
              skill: string;
              state: string;
              expires?: string | null;
            }[];
            return list.length === 0 ? (
              <p className="text-muted">{t('noTraining')}</p>
            ) : (
              <ul className="grid gap-2">
                {list.map((x) => (
                  <li
                    key={x.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface p-3"
                  >
                    <span>{x.skill}</span>
                    <span className="flex items-center gap-2">
                      <ToneBadge tone="neutral">{t(`stateNames.${x.state as 'assigned'}`)}</ToneBadge>
                      {x.state === 'assigned' && (
                        <Button size="sm" onClick={() => setFinishing(x)}>
                          {t('complete')}
                        </Button>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            );
          }}
        </QueryView>
      </Section>
      {correcting && <Correct a={correcting} onClose={() => setCorrecting(null)} />}
      {asking && <Ask onClose={() => setAsking(false)} />}
      {withdrawing && <Withdraw l={withdrawing} onClose={() => setWithdrawing(null)} />}
      {finishing && <Finish tr={finishing} onClose={() => setFinishing(null)} />}
    </div>
  );
}
