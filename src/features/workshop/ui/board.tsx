'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { dirOf, type Locale } from '@/shared/i18n/config';
import { Word } from '@/shared/i18n/word';
import { cairoDayHour, cairoToUtc, formatDateTime, formatTime } from '@/shared/lib/time';
import { useNames } from '@/shared/names/named';
import { PartnerPicker, StaffPicker } from '@/shared/pickers/pickers';
import { Button } from '@/shared/ui/button';
import { Checkbox, DateInput, DateTimeInput, DecimalInput, Select, TextInput } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import {
  type Reservation,
  type Resource,
  openOrdersQuery,
  reservationsQuery,
  resourcesQuery,
  useAddResource,
  useBook,
  useEndReservation,
} from '../api';
import { canEnd, hours, nowAt, place, rangeOf } from '../rules';

const conflictCode = 'slot_taken';

function Book({
  day,
  preset,
  resources,
  onClose,
}: {
  day: string;
  preset?: { resource: string; from: number; to: number };
  resources: Resource[];
  onClose: () => void;
}) {
  const t = useTranslations('workshop');
  const toast = useToast();
  const book = useBook();
  const orders = useQuery(openOrdersQuery());
  const [order, setOrder] = useState('');
  const [resource, setResource] = useState(preset?.resource ?? resources[0]?.id ?? '');
  const at = (h: number) => cairoToUtc(`${day}T${String(h).padStart(2, '0')}:00`);
  const [starts, setStarts] = useState<string | null>(preset ? at(preset.from) : null);
  const [ends, setEnds] = useState<string | null>(preset ? at(preset.to) : null);
  const [priority, setPriority] = useState('1');
  const work = order || orders.data?.[0]?.id || '';
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('bookTitle')}
      facts={[]}
      confirm={t('book')}
      command={book}
      input={() => ({ work, resource, starts: starts!, ends: ends!, priority: Number(priority) })}
      ready={!!work && !!resource && !!starts && !!ends}
      blocker={({ code, department }) =>
        code === conflictCode ? t('conflict', { order: department ?? '' }) : <Word code={code} />
      }
      onDone={() => toast(t('bookedDone'))}
    >
      <Field label={t('order')} required>
        <Select
          bare
          value={work}
          onChange={setOrder}
          options={(orders.data ?? []).map((o) => ({ value: o.id, label: `${o.ref} · ${o.scope}` }))}
        />
      </Field>
      <Field label={t('resource')} required>
        <Select
          bare
          value={resource}
          onChange={setResource}
          options={resources.map((r) => ({ value: r.id, label: r.label }))}
        />
      </Field>
      <Field label={t('starts')} required>
        <DateTimeInput value={starts} onChange={setStarts} />
      </Field>
      <Field label={t('ends')} required>
        <DateTimeInput value={ends} onChange={setEnds} />
      </Field>
      <Field label={t('priority')}>
        <DecimalInput value={priority} onChange={(v) => setPriority(v.replace(/\..*/, ''))} />
      </Field>
    </Decision>
  );
}

function End({ r, action, onClose }: { r: Reservation; action: 'cancel' | 'release'; onClose: () => void }) {
  const t = useTranslations('workshop');
  const toast = useToast();
  const locale = useLocale() as Locale;
  const end = useEndReservation(r, action);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(action === 'cancel' ? 'cancelTitle' : 'releaseTitle')}
      facts={[
        { label: t('starts'), value: formatDateTime(r.starts, locale) },
        { label: t('ends'), value: formatDateTime(r.ends, locale) },
        { label: 'v', value: r.version },
      ]}
      confirm={t(action)}
      danger={action === 'cancel'}
      reason={{ label: t(action === 'cancel' ? 'reasonCancel' : 'reasonRelease'), required: true }}
      command={end}
      input={(reason) => ({ reason })}
      onDone={() => toast(t('done'))}
    />
  );
}

function AddResource({ onClose }: { onClose: () => void }) {
  const t = useTranslations('workshop');
  const toast = useToast();
  const add = useAddResource();
  const [workshop, setWorkshop] = useState<string | null>(null);
  const [staff, setStaff] = useState<string | null>(null);
  const [v, setV] = useState({ kind: 'bay' as Resource['kind'], label: '', specialty: '', available: true });
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('addTitle')}
      facts={[]}
      confirm={t('add')}
      command={add}
      input={() => ({
        workshop: workshop!,
        kind: v.kind,
        label: v.label.trim(),
        specialty: v.specialty.trim(),
        available: v.available,
        ...(staff && v.kind === 'technician' ? { staff } : {}),
      })}
      ready={!!workshop && !!v.label.trim() && !!v.specialty.trim()}
      onDone={() => toast(t('added'))}
    >
      <Field label={t('workshop')} required>
        <PartnerPicker value={workshop} onChange={setWorkshop} />
      </Field>
      <Field label={t('kind')} required>
        <Select
          bare
          value={v.kind}
          onChange={(k) => setV({ ...v, kind: k as Resource['kind'] })}
          options={(['bay', 'technician', 'equipment'] as const).map((k) => ({
            value: k,
            label: t(`kinds.${k}`),
          }))}
        />
      </Field>
      {v.kind === 'technician' && (
        <Field label={t('staff')}>
          <StaffPicker value={staff} onChange={setStaff} />
        </Field>
      )}
      <Field label={t('label')} required>
        <TextInput value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} />
      </Field>
      <Field label={t('specialty')} required>
        <TextInput value={v.specialty} onChange={(e) => setV({ ...v, specialty: e.target.value })} />
      </Field>
      <Checkbox label={t('available')} checked={v.available} onChange={(a) => setV({ ...v, available: a })} />
    </Decision>
  );
}

export function WorkshopBoard() {
  const t = useTranslations('workshop');
  const locale = useLocale() as Locale;
  const today = cairoDayHour(new Date().toISOString());
  const [day, setDay] = useState(today.day);
  const resources = useQuery(resourcesQuery());
  const reservations = useQuery(reservationsQuery());
  const orders = useQuery(openOrdersQuery());
  const [booking, setBooking] = useState<{ resource: string; from: number; to: number } | 'free' | null>(
    null,
  );
  const [ending, setEnding] = useState<{ r: Reservation; action: 'cancel' | 'release' } | null>(null);
  const [adding, setAdding] = useState(false);
  const [drag, setDrag] = useState<{ resource: string; hour: number } | null>(null);
  const nameOf = useNames((reservations.data?.items ?? []).map((r) => r.work));
  const refOf = (work: string) => {
    const ref = orders.data?.find((o) => o.id === work)?.ref;
    const name = nameOf(work);
    return ref && !name.includes(ref) ? ref : name;
  };
  const line = nowAt(today, day);
  const list = resources.data?.items ?? [];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <div className="flex gap-2">
          <Button onClick={() => setAdding(true)}>{t('add')}</Button>
          <Button variant="primary" disabled={list.length === 0} onClick={() => setBooking('free')}>
            {t('book')}
          </Button>
        </div>
      </div>
      <Field label={t('day')} filter>
        <DateInput value={day} onChange={(d) => d && setDay(d)} />
      </Field>
      <p className="text-sm text-muted">{t('dragHelp')}</p>
      <QueryView query={resources} empty={t('noResources')}>
        {() => (
          <Section title={t('grid')}>
            <div dir={dirOf(locale)} className="overflow-x-auto" role="group" aria-label={t('grid')}>
              <div className="grid min-w-[44rem] gap-1">
                <div className="grid grid-cols-[8rem_1fr] items-end gap-2">
                  <span />
                  <div
                    className="relative grid"
                    style={{ gridTemplateColumns: `repeat(${hours.length}, 1fr)` }}
                  >
                    {hours.map((h) => (
                      <span key={h} className="text-center text-xs text-muted" dir="ltr">
                        {t('hour', { hour: h })}
                      </span>
                    ))}
                  </div>
                </div>
                {list.map((res) => (
                  <div key={res.id} className="grid grid-cols-[8rem_1fr] items-stretch gap-2">
                    <span className="flex flex-col justify-center text-sm font-semibold">
                      {res.label}
                      <span className="font-normal text-muted">
                        {t(`kinds.${res.kind}`)}
                        {res.available ? '' : ` · ${t('unavailable')}`}
                      </span>
                    </span>
                    <div className="relative h-12 rounded-md border border-line bg-sunken">
                      <div
                        className="absolute inset-0 grid"
                        style={{ gridTemplateColumns: `repeat(${hours.length}, 1fr)` }}
                      >
                        {hours.map((h) => (
                          <button
                            key={h}
                            type="button"
                            aria-label={t('slot', { resource: res.label, hour: h })}
                            className="border-s border-line first:border-s-0 hover:bg-accent-soft focus-visible:outline-2"
                            onPointerDown={() => setDrag({ resource: res.id, hour: h })}
                            onPointerUp={() => {
                              if (drag && drag.resource === res.id && drag.hour !== h)
                                setBooking({ resource: res.id, ...rangeOf(drag.hour, h) });
                              setDrag(null);
                            }}
                            onClick={() =>
                              (!drag || drag.hour === h) &&
                              setBooking({ resource: res.id, from: h, to: h + 1 })
                            }
                          />
                        ))}
                      </div>
                      {(reservations.data?.items ?? [])
                        .filter((r) => r.resource === res.id && r.state !== 'cancelled')
                        .map((r) => {
                          const p = place(r, day, cairoDayHour);
                          return p ? (
                            <button
                              key={r.id}
                              type="button"
                              disabled={!canEnd(r.state)}
                              onClick={() => canEnd(r.state) && setEnding({ r, action: 'release' })}
                              aria-label={t('bookingOf', {
                                order: refOf(r.work),
                                state: t(`states.${r.state}`),
                              })}
                              className="border-secondary absolute inset-y-1 grid place-items-center overflow-hidden rounded-sm border bg-accent-soft px-1 text-xs font-semibold text-ink disabled:opacity-80"
                              style={{ insetInlineStart: `${p.start}%`, inlineSize: `${p.span}%` }}
                            >
                              <Ref>{refOf(r.work)}</Ref>
                            </button>
                          ) : null;
                        })}
                      {line !== null && (
                        <span
                          aria-hidden
                          className="bg-secondary pointer-events-none absolute inset-y-0 w-px"
                          style={{ insetInlineStart: `${line}%` }}
                        />
                      )}
                    </div>
                  </div>
                ))}
                {line !== null && (
                  <p className="text-secondary-fg text-sm font-semibold" dir="ltr">
                    {t('now', {
                      time: `${String(Math.floor(today.hour)).padStart(2, '0')}:${String(Math.floor((today.hour % 1) * 60)).padStart(2, '0')}`,
                    })}
                  </p>
                )}
              </div>
            </div>
          </Section>
        )}
      </QueryView>
      <QueryView query={reservations} empty={t('noResources')}>
        {(page) => (
          <Section title={t('booked')}>
            <ul className="grid gap-2">
              {page.items
                .filter((r) => r.state === 'booked')
                .map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                  >
                    <span className="grid">
                      <Ref>{refOf(r.work)}</Ref>
                      <span className="text-sm text-muted">
                        {list.find((x) => x.id === r.resource)?.label ?? ''}
                        {' · '}
                        {formatDateTime(r.starts, locale)} {'→'} {formatTime(r.ends, locale)}
                      </span>
                    </span>
                    <span className="flex gap-2">
                      <Button size="sm" onClick={() => setEnding({ r, action: 'release' })}>
                        {t('release')}
                      </Button>
                      <Button size="sm" variant="quiet" onClick={() => setEnding({ r, action: 'cancel' })}>
                        {t('cancel')}
                      </Button>
                    </span>
                  </li>
                ))}
            </ul>
          </Section>
        )}
      </QueryView>
      {booking && (
        <Book
          day={day}
          preset={booking === 'free' ? undefined : booking}
          resources={list}
          onClose={() => setBooking(null)}
        />
      )}
      {ending && <End r={ending.r} action={ending.action} onClose={() => setEnding(null)} />}
      {adding && <AddResource onClose={() => setAdding(false)} />}
    </div>
  );
}
