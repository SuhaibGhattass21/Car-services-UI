'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useWord } from '@/shared/i18n/word';
import { Named, Thumb } from '@/shared/names/named';
import { PartnerPicker, StaffPicker } from '@/shared/pickers/pickers';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Checkbox, DateTimeInput, Segmented, Select, TextInput } from '@/shared/ui/controls';
import { Age, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { HazardFlag, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Dispatch,
  type WaitingJob,
  confirmedRequestsQuery,
  dispatchesQuery,
  districtsQuery,
  eligibleQuery,
  type DispatchEvent,
  useMoveDispatch,
  useRecordDelay,
  useSendDispatch,
  waitingJobsQuery,
} from '../api';
import {
  allReady,
  attemptsOf,
  boardGroups,
  eventNeedsReason,
  nextEvents,
  readinessItems,
  skillsOf,
  statusTone,
} from '../rules';

type EligibleTeam = {
  id: string;
  name: string;
  skills: unknown;
  status: 'available' | 'busy' | 'returning' | 'unavailable';
};
const attemptTone = {
  assigned: 'waiting',
  accepted: 'progress',
  arrived: 'progress',
  completed: 'success',
  failed: 'danger',
  cancelled: 'neutral',
} as const;

/** Attempts that are still happening. The finished ones wait behind one line. */
const running: Dispatch['state'][] = ['assigned', 'accepted', 'arrived', 'failed'];

function Delay({ job, dispatch, onClose }: { job: string; dispatch?: string; onClose: () => void }) {
  const t = useTranslations('dispatch');
  const toast = useToast();
  const delay = useRecordDelay();
  const [source, setSource] = useState('company');
  const [starts, setStarts] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('delayTitle')}
      facts={[{ label: t('version'), value: <Named id={job} /> }]}
      confirm={t('delay')}
      reason={{ label: t('reason'), required: true }}
      command={delay}
      input={(reason) => ({
        job,
        ...(dispatch ? { dispatch } : {}),
        source: source as 'company',
        starts: starts!,
        ...(ends ? { ends } : {}),
        reason,
      })}
      ready={!!starts}
      onDone={() => toast(t('delayRecorded'))}
    >
      <Field label={t('source')} required>
        <Select
          bare
          value={source}
          onChange={setSource}
          options={(['customer', 'company', 'provider', 'other'] as const).map((s) => ({
            value: s,
            label: t(`sources.${s}`),
          }))}
        />
      </Field>
      <Field label={t('starts')} required>
        <DateTimeInput value={starts} onChange={setStarts} />
      </Field>
      <Field label={t('ends')}>
        <DateTimeInput value={ends} onChange={setEnds} />
      </Field>
    </Decision>
  );
}

function Move({ attempt, onClose }: { attempt: Dispatch; onClose: () => void }) {
  const t = useTranslations('dispatch');
  const toast = useToast();
  const move = useMoveDispatch(attempt);
  const events = nextEvents(attempt.state);
  const [event, setEvent] = useState<DispatchEvent>(events[0]!);
  const [captured, setCaptured] = useState<string | null>(() => new Date().toISOString());
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('moveTitle')}
      facts={[
        { label: t('team'), value: <Named id={attempt.team} link={false} /> },
        { label: t('now'), value: t(`states.${attempt.state}`) },
      ]}
      confirm={t(`events.${event}`)}
      danger={eventNeedsReason(event)}
      reason={{ label: t('reason'), required: eventNeedsReason(event) }}
      command={move}
      input={(reason) => ({ event, captured: captured!, ...(reason ? { reason } : {}) })}
      ready={!!captured}
      onDone={() => toast(t('moved'))}
    >
      <Field label={t('what')} required>
        <Segmented
          label={t('what')}
          value={event}
          onChange={(e) => setEvent(e as DispatchEvent)}
          options={events.map((e) => ({ value: e, label: t(`events.${e}`) }))}
        />
      </Field>
      <Field label={t('when')} required>
        <DateTimeInput value={captured} onChange={setCaptured} />
      </Field>
    </Decision>
  );
}

function Send({
  job,
  team,
  districtName,
  onClose,
}: {
  job: WaitingJob;
  team: EligibleTeam;
  districtName: string;
  onClose: () => void;
}) {
  const t = useTranslations('dispatch');
  const toast = useToast();
  const send = useSendDispatch(job);
  const [crew, setCrew] = useState<{
    engineer: string | null;
    technician: string | null;
    driver: string | null;
  }>({ engineer: null, technician: null, driver: null });
  const [partner, setPartner] = useState<string | null>(null);
  const [eta, setEta] = useState<string | null>(null);
  const [text, setText] = useState({ origin: '', destination: '', route: '', unit: '' });
  const [ready, setReady] = useState<Record<string, boolean>>({});
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('sendTitle', { team: team.name })}
      facts={[
        { label: t('district'), value: districtName },
        { label: t('vehicle'), value: <Named id={job.vehicle} /> },
        { label: t('version'), value: job.version },
      ]}
      confirm={t('send')}
      command={send}
      input={() => ({
        team: team.id,
        eta: eta!,
        origin: text.origin.trim(),
        // The checklist items are not offered yet (backend-questions Q85): none are sent.
        readiness: {
          qualifications: ready.qualifications === true,
          equipment: ready.equipment === true,
          supplies: ready.supplies === true,
          vehicle_ready: ready.vehicle_ready === true,
          checklist: [],
        },
        ...(crew.engineer ? { engineer: crew.engineer } : {}),
        ...(crew.technician ? { technician: crew.technician } : {}),
        ...(crew.driver ? { driver: crew.driver } : {}),
        ...(text.unit.trim() ? { unit: text.unit.trim() } : {}),
        ...(partner ? { tow_provider: partner } : {}),
        ...(text.destination.trim() ? { destination: text.destination.trim() } : {}),
        ...(text.route.trim() ? { route: text.route.trim() } : {}),
      })}
      ready={!!eta && !!text.origin.trim() && allReady(ready)}
      onDone={() => toast(t('sent'))}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('engineer')}>
          <StaffPicker value={crew.engineer} onChange={(engineer) => setCrew({ ...crew, engineer })} />
        </Field>
        <Field label={t('technician')}>
          <StaffPicker value={crew.technician} onChange={(technician) => setCrew({ ...crew, technician })} />
        </Field>
        <Field label={t('driver')}>
          <StaffPicker value={crew.driver} onChange={(driver) => setCrew({ ...crew, driver })} />
        </Field>
        <Field label={t('unit')}>
          <RecordPicker kind="unit" value={text.unit} onChange={(unit) => setText({ ...text, unit })} />
        </Field>
        <Field label={t('towProvider')}>
          <PartnerPicker value={partner} onChange={setPartner} />
        </Field>
        <Field label={t('eta')} required>
          <DateTimeInput value={eta} onChange={setEta} />
        </Field>
        <Field label={t('origin')} required>
          <TextInput value={text.origin} onChange={(e) => setText({ ...text, origin: e.target.value })} />
        </Field>
        <Field label={t('destination')}>
          <TextInput
            value={text.destination}
            onChange={(e) => setText({ ...text, destination: e.target.value })}
          />
        </Field>
      </div>
      <Field label={t('route')}>
        <TextInput value={text.route} onChange={(e) => setText({ ...text, route: e.target.value })} />
      </Field>
      <fieldset className="grid gap-1">
        <legend className="text-sm font-semibold">{t('readiness')}</legend>
        {readinessItems.map((k) => (
          <Checkbox
            key={k}
            label={t(`ready.${k}`)}
            checked={ready[k] === true}
            onChange={(on) => setReady({ ...ready, [k]: on })}
          />
        ))}
        {!allReady(ready) && <p className="text-sm text-muted">{t('readyNeeded')}</p>}
      </fieldset>
    </Decision>
  );
}

/** Jobs on the left by district, eligible teams on the right, attempts below. No other district's team is ever offered. */
export function DispatchBoard() {
  const t = useTranslations('dispatch');
  const word = useWord();
  const ops = useSession().roles.includes('Ops');
  const jobs = useQuery(waitingJobsQuery());
  const requests = useQuery(confirmedRequestsQuery());
  const districts = useQuery(districtsQuery());
  const attempts = useQuery(dispatchesQuery());
  const [selected, setSelected] = useState<string | null>(null);
  const [team, setTeam] = useState<EligibleTeam | null>(null);
  const [dialog, setDialog] = useState<'send' | 'delay' | null>(null);

  const requestOf = new Map((requests.data?.items ?? []).map((r) => [r.id, r]));
  const names = new Map((districts.data?.items ?? []).map((d) => [d.id, d.name]));
  const job = jobs.data?.items.find((j) => j.id === selected);
  const request = job ? requestOf.get(job.request) : undefined;
  const district = request?.district;
  const eligible = useQuery({
    ...eligibleQuery(district ?? '', selected ?? ''),
    enabled: !!district && !!selected,
  });
  const jobAttempts = selected ? attemptsOf(attempts.data?.items ?? [], selected) : [];
  const accepted =
    !!team &&
    jobAttempts.some((a) => a.team === team.id && (a.state === 'accepted' || a.state === 'arrived'));

  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label={t('waiting')} className="grid content-start gap-4">
          <h2 className="text-xl font-semibold">{t('waiting')}</h2>
          <QueryView query={jobs} empty={t('noJobs')}>
            {(page) =>
              boardGroups(
                page.items,
                (j) => requestOf.get(j.request)?.district,
                (j) => !!requestOf.get(j.request)?.hazard,
                names,
              ).map((g) => (
                <div key={g.district ?? 'none'} className="grid gap-2">
                  <h3 className="text-sm font-semibold text-muted">{g.name ?? t('unknownDistrict')}</h3>
                  <ul className="grid gap-2">
                    {g.jobs.map((j) => (
                      <li key={j.id}>
                        <button
                          type="button"
                          aria-pressed={j.id === selected}
                          onClick={() => {
                            setSelected(j.id);
                            setTeam(null);
                          }}
                          className={cn(
                            'openable flex w-full items-center justify-between gap-3 rounded-md border bg-surface p-3 text-start',
                            j.id === selected ? 'border-brand' : 'border-line',
                          )}
                        >
                          <Thumb id={j.vehicle} />
                          <span className="grid min-w-0 flex-1 gap-0.5">
                            <span className="flex flex-wrap items-center gap-2 font-semibold">
                              <Ref>{j.ref}</Ref>
                              {requestOf.get(j.request)?.hazard && <HazardFlag />}
                            </span>
                            <span className="truncate text-sm text-muted">
                              {requestOf.get(j.request)?.address ?? ''}
                            </span>
                          </span>
                          <Age at={j.created_at} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            }
          </QueryView>
        </section>

        <section aria-label={t('eligible')} className="grid content-start gap-4">
          <h2 className="text-xl font-semibold">{t('eligible')}</h2>
          {!job && <p className="text-muted">{t('pickJob')}</p>}
          {job && district && (
            <QueryView
              query={eligible}
              empty={
                <NoTeam district={names.get(district) ?? ''} onEta={() => setDialog('delay')} canAct={ops} />
              }
            >
              {(res) => {
                const list = res.items as unknown as EligibleTeam[];
                if (list.length === 0)
                  return (
                    <NoTeam
                      district={names.get(district) ?? ''}
                      onEta={() => setDialog('delay')}
                      canAct={ops}
                    />
                  );
                return (
                  <ul className="grid gap-2">
                    {list.map((c) => {
                      const on = team?.id === c.id;
                      const skills = skillsOf(c);
                      return (
                        <li
                          key={c.id}
                          className={cn(
                            'grid gap-2 rounded-md border bg-surface p-3',
                            on ? 'border-brand' : 'border-line',
                          )}
                        >
                          <span className="flex items-center justify-between gap-2 font-semibold">
                            {c.name}
                            <ToneBadge tone={statusTone[c.status]}>{t(`statuses.${c.status}`)}</ToneBadge>
                          </span>
                          <span className="text-sm text-muted">
                            {skills.length
                              ? t('skills', { skills: skills.map(word).join(', ') })
                              : t('noSkills')}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {ops && (
                              <Button
                                size="sm"
                                variant={on ? 'secondary' : 'primary'}
                                onClick={() => setTeam(c)}
                              >
                                {on ? t('chosen') : t('choose')}
                              </Button>
                            )}
                            {ops && on && (
                              <Button size="sm" variant="primary" onClick={() => setDialog('send')}>
                                {t('send')}
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                );
              }}
            </QueryView>
          )}
          {job && !district && (
            <NoTeam district={t('unknownDistrict')} onEta={() => setDialog('delay')} canAct={ops} />
          )}
          {job && team && (
            <div aria-live="polite" className="flex items-center gap-3 text-sm">
              <span
                aria-hidden
                className={cn(
                  'h-0 flex-1 border-t-2',
                  accepted ? 'border-solid border-brand' : 'border-dashed border-line-strong',
                )}
              />
              <span>{accepted ? t('linkAccepted') : t('linkPending')}</span>
            </div>
          )}
        </section>
      </div>

      <Section title={t('attempts')}>
        <QueryView query={attempts} empty={t('noAttempts')}>
          {(page) => {
            const sorted = [...page.items].sort((a, b) => b.assigned.localeCompare(a.assigned));
            const now = sorted.filter((a) => running.includes(a.state));
            const before = sorted.filter((a) => !running.includes(a.state));
            return (
              <div className="grid gap-4">
                <ul className="grid gap-2 lg:grid-cols-2">
                  {now.map((a) => (
                    <Attempt key={a.id} attempt={a} />
                  ))}
                </ul>
                {before.length > 0 && (
                  <details className="group">
                    <summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 font-semibold">
                      <ChevronDown
                        aria-hidden
                        className="size-4 transition-transform duration-(--quick) group-open:rotate-180"
                      />
                      {t('earlier', { count: before.length })}
                    </summary>
                    <ul className="mt-2 grid gap-2 lg:grid-cols-2">
                      {before.map((a) => (
                        <Attempt key={a.id} attempt={a} />
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            );
          }}
        </QueryView>
      </Section>

      {dialog === 'send' && job && team && (
        <Send
          job={job}
          team={team}
          districtName={district ? (names.get(district) ?? '') : ''}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'delay' && job && <Delay job={job.id} onClose={() => setDialog(null)} />}
    </div>
  );
}

function NoTeam({ district, onEta, canAct }: { district: string; onEta: () => void; canAct: boolean }) {
  const t = useTranslations('dispatch');
  return (
    <div className="grid gap-2 rounded-md bg-waiting-bg p-4 text-waiting-fg">
      <p className="font-semibold">{t('noTeam', { district })}</p>
      <p className="text-sm">{t('noTeamHelp')}</p>
      <div hidden={!canAct}>
        <Button onClick={onEta}>{t('updateEta')}</Button>
      </div>
    </div>
  );
}

function Attempt({ attempt }: { attempt: Dispatch }) {
  const t = useTranslations('dispatch');
  const ops = useSession().roles.includes('Ops');
  const [moving, setMoving] = useState(false);
  return (
    <li className="grid gap-1 rounded-md border border-line bg-surface p-3">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-3">
          <Thumb id={attempt.job} />
          <span className="grid min-w-0">
            <Named id={attempt.team} picture={false} />
            <span className="text-sm text-muted">
              <Named id={attempt.job} detail picture={false} />
            </span>
          </span>
        </span>
        <ToneBadge tone={attemptTone[attempt.state]}>{t(`states.${attempt.state}`)}</ToneBadge>
      </span>
      <span className="flex items-center justify-between gap-3 text-sm text-muted">
        <Age at={attempt.assigned} />
        {ops && nextEvents(attempt.state).length > 0 && (
          <Button size="sm" onClick={() => setMoving(true)}>
            {t('move')}
          </Button>
        )}
      </span>
      {attempt.state === 'failed' && attempt.reason && (
        <span className="text-sm text-danger-fg">{t('failedReason', { reason: attempt.reason })}</span>
      )}
      {moving && <Move attempt={attempt} onClose={() => setMoving(false)} />}
    </li>
  );
}
