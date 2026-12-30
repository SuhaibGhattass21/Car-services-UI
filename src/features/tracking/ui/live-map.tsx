'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { type Reading, hasPosition, merge } from '@/domain/live';
import { LiveDot } from '@/shared/brand/live-dot';
import type { Locale } from '@/shared/i18n/config';
import { formatAge } from '@/shared/lib/time';
import { Map as FleetMap, type MapMark } from '@/shared/map/map';
import { Named, useNames } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { usePlates } from '@/shared/pickers/vehicle-cell';
import { Allow } from '@/shared/session';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { Ref } from '@/shared/ui/data';
import {
  type Tracking,
  fleetMapQuery,
  positionsQuery,
  sessionsQuery,
  useAuthorizeSource,
  useEndTracking,
  useStartTracking,
} from '../api';
import { kindsOf, oneSubject, validWindow } from '../rules';

/** The fleet map reading of every subject, newest kept: a slow poll never moves a mark back. */
function useReadings(items: Reading[] | undefined) {
  const [known, setKnown] = useState<Map<string, Reading>>(new Map());
  const [seen, setSeen] = useState<Reading[] | undefined>();
  if (items && items !== seen) {
    setSeen(items);
    setKnown((k) => merge(k, items));
  }
  return known;
}

function Sessions({ sessions, onTrace }: { sessions: Tracking[]; onTrace: (s: Tracking) => void }) {
  const t = useTranslations('map.live');
  const toast = useToast();
  const [ending, setEnding] = useState<Tracking | null>(null);
  const end = useEndTracking(ending ?? { id: '', version: 0 });
  return (
    <Section title={t('sessions')}>
      {sessions.length === 0 ? (
        <p className="text-muted">{t('noSessions')}</p>
      ) : (
        <ul className="grid gap-2">
          {sessions.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface p-3"
            >
              <span className="flex items-center gap-2">
                <Named id={s.unit ?? s.vehicle ?? s.job ?? s.id} />
                <ToneBadge tone={s.state === 'active' ? 'success' : 'neutral'}>
                  {t(`sessionStates.${s.state}`)}
                </ToneBadge>
              </span>
              <span className="flex gap-2">
                <Button size="sm" onClick={() => onTrace(s)}>
                  {t('trace')}
                </Button>
                <Allow roles={['Ops', 'Fleet']}>
                  {s.state !== 'ended' && (
                    <Button size="sm" variant="quiet" onClick={() => setEnding(s)}>
                      {t('end')}
                    </Button>
                  )}
                </Allow>
              </span>
            </li>
          ))}
        </ul>
      )}
      {ending && (
        <Decision
          open
          onOpenChange={(o) => !o && setEnding(null)}
          title={t('endTitle')}
          facts={[
            { label: t('device'), value: <Ref>{ending.device}</Ref> },
            { label: 'v', value: ending.version },
          ]}
          confirm={t('end')}
          danger
          reason={{ label: t('reason'), required: true }}
          command={end}
          input={(reason) => ({ reason })}
          onDone={() => toast(t('ended'))}
        >
          <p className="text-sm text-muted">{t('endHelp')}</p>
        </Decision>
      )}
    </Section>
  );
}

function Start() {
  const t = useTranslations('map.live');
  const toast = useToast();
  const start = useStartTracking();
  const [kind, setKind] = useState<'unit' | 'vehicle' | 'job'>('unit');
  const [id, setId] = useState('');
  const [device, setDevice] = useState('');
  const [authority, setAuthority] = useState('');
  const subject = { [kind]: id.trim() || undefined } as { job?: string; vehicle?: string; unit?: string };
  const ready = oneSubject(subject) && !!device.trim() && !!authority.trim();
  return (
    <Adding label={t('startTitle')} help={t('startHelp')}>
      {(close) => (
        <div className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t('subjectKind')} required>
              <Select
                bare
                value={kind}
                onChange={(k) => setKind(k as 'unit')}
                options={(['unit', 'vehicle', 'job'] as const).map((k) => ({
                  value: k,
                  label: t(`subjects.${k}`),
                }))}
              />
            </Field>
            <Field label={t('subjectId')} required>
              <RecordPicker kind={kind} value={id} onChange={setId} key={kind} />
            </Field>
            <Field label={t('device')} required>
              <TextInput dir="ltr" value={device} onChange={(e) => setDevice(e.target.value)} />
            </Field>
            <Field label={t('authority')} required>
              <TextInput dir="ltr" value={authority} onChange={(e) => setAuthority(e.target.value)} />
            </Field>
          </div>
          <div>
            <Button
              variant="primary"
              disabled={!ready}
              busy={start.isPending}
              onClick={() =>
                start.mutate(
                  { ...subject, device: device.trim(), authority: authority.trim() },
                  {
                    onSuccess: () => {
                      close();
                      toast(t('started'));
                      setId('');
                      setDevice('');
                    },
                  },
                )
              }
            >
              {t('start')}
            </Button>
          </div>
        </div>
      )}
    </Adding>
  );
}

function Authorize() {
  const t = useTranslations('map.live');
  const toast = useToast();
  const authorize = useAuthorizeSource();
  const [kind, setKind] = useState<'unit' | 'vehicle'>('unit');
  const [source, setSource] = useState('');
  const sourceVersion = useVersionOf(source.trim(), target.trackSource);
  const [device, setDevice] = useState('');
  const [authority, setAuthority] = useState('');
  return (
    <Allow roles={['Ops']}>
      <Adding label={t('authorize')} primary={false} help={t('authorizeHelp')}>
        {(close) => (
          <div className="grid gap-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={t('subjectKind')} required>
                <Select
                  bare
                  value={kind}
                  onChange={(k) => setKind(k as 'unit')}
                  options={(['unit', 'vehicle'] as const).map((k) => ({
                    value: k,
                    label: t(`subjects.${k}`),
                  }))}
                />
              </Field>
              <Field label={t('target')} required>
                <RecordPicker kind={kind} value={source} onChange={setSource} key={kind} />
              </Field>
              <Field label={t('device')} required>
                <TextInput dir="ltr" value={device} onChange={(e) => setDevice(e.target.value)} />
              </Field>
              <Field label={t('authority')} required>
                <TextInput value={authority} onChange={(e) => setAuthority(e.target.value)} />
              </Field>
            </div>
            <div>
              <Button
                disabled={!source.trim() || !device.trim() || !authority.trim()}
                busy={authorize.isPending}
                onClick={() =>
                  authorize.mutate(
                    {
                      target: source.trim(),
                      version: sourceVersion,
                      kind,
                      device: device.trim(),
                      authority: authority.trim(),
                    },
                    {
                      onSuccess: () => {
                        close();
                        toast(t('authorized'));
                        setSource('');
                        setDevice('');
                        setAuthority('');
                      },
                    },
                  )
                }
              >
                {t('authorize')}
              </Button>
            </div>
          </div>
        )}
      </Adding>
    </Allow>
  );
}

function Trace({
  onAsk,
  points,
  loading,
}: {
  onAsk: (w: { from: string; until: string }) => void;
  points: number | null;
  loading: boolean;
}) {
  const t = useTranslations('map.live');
  const [from, setFrom] = useState<string | null>(null);
  const [until, setUntil] = useState<string | null>(null);
  return (
    <Section title={t('traceTitle')}>
      <div className="grid gap-3 md:grid-cols-3 md:items-end">
        <Field label={t('from')} required>
          <DateTimeInput value={from} onChange={setFrom} />
        </Field>
        <Field label={t('until')} required>
          <DateTimeInput value={until} onChange={setUntil} />
        </Field>
        <Button
          disabled={!validWindow(from, until)}
          busy={loading}
          onClick={() => onAsk({ from: from!, until: until! })}
        >
          {t('show')}
        </Button>
      </div>
      {points !== null && (
        <p className="text-sm text-muted">{points === 0 ? t('noPoints') : t('points', { count: points })}</p>
      )}
    </Section>
  );
}

export function LiveMap() {
  const t = useTranslations('map.live');
  const locale = useLocale() as Locale;
  const map = useQuery(fleetMapQuery());
  const sessions = useQuery(sessionsQuery());
  const plates = usePlates();
  const known = useReadings(map.data?.items as Reading[] | undefined);
  const kinds = useMemo(() => kindsOf(sessions.data?.items ?? []), [sessions.data]);
  const [now] = useState(() => Date.now());
  const [tracing, setTracing] = useState<Tracking | null>(null);
  const [window_, setWindow] = useState<{ from: string; until: string } | null>(null);
  const positions = useQuery({
    ...positionsQuery(tracing?.id ?? '', window_?.from ?? '', window_?.until ?? ''),
    enabled: !!tracing && !!window_,
  });
  const trace = positions.data?.items.map((p) => [p.lon, p.lat] as [number, number]);
  const readings = [...known.values()];
  const nameOf = useNames(readings.map((r) => r.subject));
  const name = (subject: string) => plates.get(subject) ?? nameOf(subject);
  const line = (r: Reading) =>
    t('statusLine', {
      status: t(`status.${r.status}`),
      age: r.captured ? formatAge(r.captured, Math.max(now, Date.parse(r.captured)), locale) : t('noReading'),
    });
  const marks: MapMark[] = readings.filter(hasPosition).map((r) => ({
    id: r.subject,
    lat: r.lat,
    lon: r.lon,
    kind: kinds.get(r.subject) ?? 'unit',
    status: r.status,
    label: `${name(r.subject)}: ${line(r)}`,
  }));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <div className="flex flex-wrap gap-3">
          <Authorize />
          <Start />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <FleetMap marks={marks} trace={trace} label={t('map')} />
        <section aria-label={t('list')} className="grid content-start gap-2">
          <h2 className="text-xl font-semibold">{t('list')}</h2>
          <QueryView query={map} empty={t('empty')}>
            {() => (
              <ul className="grid gap-2">
                {readings.map((r) => (
                  <li key={r.subject} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                    <span className="flex items-center justify-between gap-2 font-semibold">
                      {name(r.subject)}
                      <ToneBadge tone="neutral">
                        {(kinds.get(r.subject) ?? 'unit') === 'vehicle' ? t('kindVehicle') : t('kindUnit')}
                      </ToneBadge>
                    </span>
                    <LiveDot status={r.status} label={line(r)} />
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </section>
      </div>
      <QueryView query={sessions} empty={t('noSessions')}>
        {(page) => (
          <Sessions
            sessions={page.items}
            onTrace={(s) => {
              setTracing(s);
              setWindow(null);
            }}
          />
        )}
      </QueryView>
      {tracing && (
        <Trace
          onAsk={setWindow}
          points={positions.data ? positions.data.items.length : null}
          loading={positions.isFetching}
        />
      )}
    </div>
  );
}
