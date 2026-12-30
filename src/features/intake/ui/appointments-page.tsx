'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { Ellipsis } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DropdownMenu } from 'radix-ui';
import { useState } from 'react';
import { Named } from '@/shared/names/named';
import { StaffPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { DateInput, DateTimeInput, Select, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { utcToCairo } from '@/shared/lib/time';
import {
  type Appointment,
  appointmentsQuery,
  useBookVisit,
  useCompleteVisit,
  useConfirmVisit,
  useRescheduleVisit,
} from '../api';
import { cairoSlot, dayList, visitTime } from '../rules';

const capacityTone = { pending: 'neutral', available: 'success', unavailable: 'danger' } as const;
type Kind = 'confirm' | 'reschedule' | 'complete';

function Act({ visit, kind, onClose }: { visit: Appointment; kind: Kind; onClose: () => void }) {
  const t = useTranslations('scheduling.visits');
  const toast = useToast();
  const confirm = useConfirmVisit(visit);
  const move = useRescheduleVisit(visit);
  const done = useCompleteVisit(visit);
  const [time, setTime] = useState<string | null>(visitTime(visit));
  const [staff, setStaff] = useState<string | null>(visit.assigned ?? null);
  const facts = [
    { label: t('location'), value: visit.location },
    { label: 'v', value: visit.version },
  ];
  if (kind === 'confirm')
    return (
      <Decision
        open
        onOpenChange={(o) => !o && onClose()}
        title={t('confirmTitle')}
        facts={facts}
        confirm={t('confirm')}
        command={confirm}
        input={() => ({ confirmed: time!, ...(staff ? { assigned: staff } : {}) })}
        ready={!!time}
        onDone={() => toast(t('confirmed'))}
      >
        <Field label={t('time')} required>
          <DateTimeInput value={time} onChange={setTime} />
        </Field>
        <Field label={t('assigned')}>
          <StaffPicker value={staff} onChange={setStaff} />
        </Field>
      </Decision>
    );
  if (kind === 'reschedule')
    return (
      <Decision
        open
        onOpenChange={(o) => !o && onClose()}
        title={t('rescheduleTitle')}
        facts={facts}
        confirm={t('reschedule')}
        reason={{ label: t('reason'), required: true }}
        command={move}
        input={(reason) => ({ requested: time!, reason })}
        ready={!!time}
        onDone={() => toast(t('rescheduled'))}
      >
        <Field label={t('newTime')} required>
          <DateTimeInput value={time} onChange={setTime} />
        </Field>
      </Decision>
    );
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('completeTitle')}
      facts={facts}
      confirm={t('complete')}
      command={done}
      input={() => undefined}
      onDone={() => toast(t('completed'))}
    >
      <p className="text-sm text-muted">{t('completeHelp')}</p>
    </Decision>
  );
}

function VisitCard({ visit, ops, open }: { visit: Appointment; ops: boolean; open: (k: Kind) => void }) {
  const t = useTranslations('scheduling.visits');
  const slot = cairoSlot(visitTime(visit));
  const live = visit.state !== 'cancelled' && visit.state !== 'completed';
  return (
    <div className="grid gap-1 rounded-md border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2 font-semibold">
          <span className="ltr-data">{slot.time}</span>
          {t(`methods.${visit.method}`)}
          <StatusBadge entity="appointment" state={visit.state} />
          <ToneBadge tone={capacityTone[visit.capacity]}>{t(`capacity.${visit.capacity}`)}</ToneBadge>
        </span>
        {ops && live && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button size="sm" aria-label={t('actions', { time: slot.time })}>
                <Ellipsis aria-hidden className="size-4" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                className="z-50 min-w-44 rounded-md border border-line bg-raised p-1 shadow-float"
              >
                {(['confirm', 'reschedule', 'complete'] as const)
                  .filter((k) =>
                    k === 'confirm'
                      ? ['requested', 'rescheduled'].includes(visit.state)
                      : k === 'complete'
                        ? visit.state === 'confirmed'
                        : visit.state === 'confirmed' || visit.state === 'requested',
                  )
                  .map((k) => (
                    <DropdownMenu.Item
                      key={k}
                      onSelect={() => open(k)}
                      className="flex h-10 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold outline-none data-highlighted:bg-accent-soft"
                    >
                      {t(k)}
                    </DropdownMenu.Item>
                  ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
      <span className="text-sm text-muted">
        {visit.location} · <Named id={visit.request} />
      </span>
      {visit.confirmed && (
        <span className="text-sm text-muted">
          {t('requested', { time: cairoSlot(visit.requested).time })}
        </span>
      )}
      {visit.reason && <span className="text-sm">{visit.reason}</span>}
    </div>
  );
}

function Book() {
  const t = useTranslations('scheduling.visits');
  const toast = useToast();
  const book = useBookVisit();
  const [request, setRequest] = useState('');
  const requestVersion = useVersionOf(request.trim(), target.request);
  const [method, setMethod] = useState('pickup');
  const [when, setWhen] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  return (
    <Adding label={t('book')} help={t('bookHelp')}>
      {(close) => (
        <div className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t('requestId')} required>
              <RecordPicker kind="request" value={request} onChange={setRequest} />
            </Field>
            <Field label={t('book')} required>
              <Select
                bare
                value={method}
                onChange={setMethod}
                options={(['pickup', 'dropoff', 'onsite'] as const).map((m) => ({
                  value: m,
                  label: t(`methods.${m}`),
                }))}
              />
            </Field>
            <Field label={t('newTime')} required>
              <DateTimeInput value={when} onChange={setWhen} />
            </Field>
            <Field label={t('location')} required>
              <TextInput value={location} onChange={(e) => setLocation(e.target.value)} />
            </Field>
          </div>
          <div>
            <Button
              variant="primary"
              disabled={!request.trim() || !when || !location.trim()}
              busy={book.isPending}
              onClick={() =>
                book.mutate(
                  {
                    request: request.trim(),
                    version: requestVersion,
                    method: method as 'pickup',
                    requested: when!,
                    location: location.trim(),
                  },
                  {
                    onSuccess: () => {
                      close();
                      toast(t('booked'));
                    },
                  },
                )
              }
            >
              {t('book_')}
            </Button>
          </div>
        </div>
      )}
    </Adding>
  );
}

/** A day list by hour with the capacity decision on each visit. Operations confirms, moves or completes. */
export function AppointmentsPage() {
  const t = useTranslations('scheduling.visits');
  const roles = useSession().roles;
  const ops = roles.includes('Ops');
  const query = useQuery(appointmentsQuery());
  const [day, setDay] = useState(() => utcToCairo(new Date().toISOString()).slice(0, 10));
  const [dialog, setDialog] = useState<{ kind: Kind; visit: Appointment } | null>(null);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <Book />
      </div>
      <Field label={t('day')} filter>
        <DateInput value={day} onChange={setDay} />
      </Field>
      <QueryView query={query} empty={t('empty')}>
        {(page) => {
          const hours = dayList(page.items, day);
          return hours.length === 0 ? (
            <p className="text-muted">{t('empty')}</p>
          ) : (
            <ol aria-label={t('title')} className="grid gap-4">
              {hours.map((h) => (
                <li key={h.hour} className="grid gap-2 md:grid-cols-[5rem_1fr]">
                  <span className="ltr-data text-lg font-semibold">
                    {t('hour', { hour: String(h.hour).padStart(2, '0') })}
                  </span>
                  <div className="grid gap-2">
                    {h.items.map((v) => (
                      <VisitCard
                        key={v.id}
                        visit={v}
                        ops={ops}
                        open={(kind) => setDialog({ kind, visit: v })}
                      />
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          );
        }}
      </QueryView>
      {dialog && <Act kind={dialog.kind} visit={dialog.visit} onClose={() => setDialog(null)} />}
    </div>
  );
}
