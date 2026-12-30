'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { lookupQuery } from '@/shared/pickers/api';
import { MakeModelPicker } from '@/shared/pickers/pickers';
import { Button } from '@/shared/ui/button';
import { DecimalInput, PhoneInput, Segmented, TextArea, TextInput } from '@/shared/ui/controls';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import { useUnsavedGuard } from '@/shared/ui/unsaved';
import { useRecordEmergency, useVerifyContact } from '../api';
import { type Answer, type RiskKey, answeredCount, hasPlace, riskQuestions } from '../rules';
import { FourWay } from './four-way';
import { ServiceTiles } from './service-tiles';

const prefs = ['onsite', 'tow', 'unknown', 'na'] as const;
type Pref = (typeof prefs)[number];

/**
 * The only thing kept across a reload is non-personal: the safety answers, the issue and the services. It lives in
 * this tab's history entry, not in any storage. Names, numbers, plates and places are never kept (R-23).
 */
interface Draft {
  risk: Partial<Record<RiskKey, Answer>>;
  preference: Pref | '';
  issue: string;
  services: string[];
}
const empty: Draft = { risk: {}, preference: '', issue: '', services: [] };
let current: Draft | null = null;
const listeners = new Set<() => void>();
const draftStore = {
  subscribe: (l: () => void) => (listeners.add(l), () => void listeners.delete(l)),
  get: () => (current ??= fromHistory()),
  server: () => empty,
  set(next: Draft) {
    current = next;
    history.replaceState({ ...(history.state ?? {}), emergency: next }, '');
    listeners.forEach((l) => l());
  },
};
const fromHistory = (): Draft =>
  (typeof history !== 'undefined' && (history.state as { emergency?: Draft } | null)?.emergency) || empty;

/**
 * Forget the kept answers when the form closes: the next caller starts clean. The address keeps them for a reload and
 * for the Back button, because they stay in that entry of the history.
 */
export const resetEmergencyDraft = () => {
  current = null;
};

export function EmergencyForm() {
  const t = useTranslations('intake.emergency');
  const toast = useToast();
  const record = useRecordEmergency();
  const services = useQuery(lookupQuery('service')).data?.items ?? [];

  const draft = useSyncExternalStore(draftStore.subscribe, draftStore.get, draftStore.server);
  const [phone, setPhone] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [vehicle, setVehicle] = useState<{ make: string | null; model: string | null }>({
    make: null,
    model: null,
  });
  const [year, setYear] = useState('');
  const [plate, setPlate] = useState('');
  const [place, setPlace] = useState({ address: '', lat: '', lon: '' });
  const [notes, setNotes] = useState('');
  const [tried, setTried] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);

  const keep = draftStore.set;
  useEffect(() => resetEmergencyDraft, []);
  useUnsavedGuard(!requestId && !!(phone || name || plate || notes || place.address));

  const placeOk = hasPlace(place);
  const risk = draft.risk;
  const complete =
    !!phone &&
    !!name.trim() &&
    !!vehicle.make &&
    !!vehicle.model &&
    /^\d{4}$/.test(year) &&
    !!plate.trim() &&
    !!draft.issue.trim() &&
    placeOk &&
    draft.services.length > 0 &&
    !!draft.preference &&
    riskQuestions.every((q) => risk[q]);
  const miss = (ok: boolean) => (tried && !ok ? { message: 'required' } : undefined);

  const send = () => {
    setTried(true);
    if (!complete) return;
    record.mutate(
      {
        phone: phone!,
        name: name.trim(),
        vehicle: {
          make: vehicle.make!,
          model: vehicle.model!,
          model_year: Number(year),
          plate: plate.trim(),
        },
        issue: draft.issue.trim(),
        ...(place.address.trim() ? { address: place.address.trim() } : {}),
        ...(place.lat && place.lon ? { lat: Number(place.lat), lon: Number(place.lon) } : {}),
        service_ids: draft.services,
        triage: {
          ...(risk as Record<RiskKey, Answer>),
          preference: draft.preference as Pref,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      },
      {
        onSuccess: (r) => {
          toast(t('saved'));
          setRequestId(r.id);
          resetEmergencyDraft();
          history.replaceState({ ...(history.state ?? {}), emergency: null }, '');
        },
      },
    );
  };

  if (requestId) return <Verify request={requestId} onAnother={() => location.reload()} />;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="grid max-w-4xl gap-6"
    >
      <header className="grid gap-1">
        <PageTitle>{t('title')}</PageTitle>
      </header>
      {tried && !complete && (
        <p role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger-fg">
          {t('required')}
        </p>
      )}

      <Section title={t('caller')}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t('phone')} required error={miss(!!phone)}>
            <PhoneInput value={phone} onChange={setPhone} />
          </Field>
          <Field label={t('name')} required error={miss(!!name.trim())}>
            <TextInput value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      </Section>

      <Section title={t('vehicle')}>
        <MakeModelPicker value={vehicle} onChange={setVehicle} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t('year')} required error={miss(/^\d{4}$/.test(year))}>
            <DecimalInput value={year} onChange={setYear} />
          </Field>
          <Field label={t('plate')} required error={miss(!!plate.trim())}>
            <TextInput value={plate} onChange={(e) => setPlate(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      </Section>

      <Section title={t('place')}>
        <p className="text-sm text-muted">{t('placeHelp')}</p>
        <Field label={t('address')} error={tried && !placeOk ? { message: 'required' } : undefined}>
          <TextInput
            value={place.address}
            onChange={(e) => setPlace({ ...place, address: e.target.value })}
            autoComplete="off"
          />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t('lat')}>
            <DecimalInput value={place.lat} onChange={(lat) => setPlace({ ...place, lat })} />
          </Field>
          <Field label={t('lon')}>
            <DecimalInput value={place.lon} onChange={(lon) => setPlace({ ...place, lon })} />
          </Field>
        </div>
        {tried && !placeOk && (
          <p role="alert" className="text-sm text-danger-fg">
            {t('needPlace')}
          </p>
        )}
      </Section>

      <Section title={t('problem')}>
        <Field label={t('issue')} required error={miss(!!draft.issue.trim())}>
          <TextArea value={draft.issue} onChange={(e) => keep({ ...draft, issue: e.target.value })} />
        </Field>
        <fieldset className="grid gap-2">
          <legend className="pb-2 text-sm font-semibold">{t('services')}</legend>
          <ServiceTiles
            services={services}
            picked={draft.services}
            onChange={(picked) => keep({ ...draft, services: picked })}
          />
          {tried && draft.services.length === 0 && (
            <p className="text-sm text-danger-fg">{t('servicesEmpty')}</p>
          )}
        </fieldset>
      </Section>

      <Section title={t('risk')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">{t('riskHelp')}</p>
          <label className="flex items-center gap-2 text-sm text-muted">
            <progress
              value={answeredCount(risk)}
              max={riskQuestions.length}
              className="h-1.5 w-40"
              aria-label={t('progress', { done: answeredCount(risk), total: riskQuestions.length })}
            />
            <span>{t('progress', { done: answeredCount(risk), total: riskQuestions.length })}</span>
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {riskQuestions.map((q) => (
            <FourWay
              key={q}
              label={t(`questions.${q}`)}
              value={risk[q]}
              onChange={(a) => keep({ ...draft, risk: { ...risk, [q]: a } })}
              labels={{
                yes: t('answers.yes'),
                no: t('answers.no'),
                unknown: t('answers.unknown'),
                na: t('answers.na'),
              }}
              error={tried && !risk[q]}
            />
          ))}
        </div>
        <Field label={t('preference')} required error={miss(!!draft.preference)}>
          <Segmented
            label={t('preference')}
            value={draft.preference}
            onChange={(v) => keep({ ...draft, preference: v as Pref })}
            options={prefs.map((p) => ({ value: p, label: t(`preferences.${p}`) }))}
          />
        </Field>
        <Field label={t('notes')}>
          <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </Section>

      <p className="text-sm text-muted">{t('draftNote')}</p>
      <div>
        <Button type="submit" variant="primary" busy={record.isPending}>
          {t('save')}
        </Button>
      </div>
    </form>
  );
}

function Verify({ request, onAnother }: { request: string; onAnother: () => void }) {
  const t = useTranslations('intake.emergency');
  const toast = useToast();
  const requestVersion = useVersionOf(request, target.request);
  const verify = useVerifyContact(request, requestVersion);
  const [evidence, setEvidence] = useState('');
  const [done, setDone] = useState(false);
  const [tried, setTried] = useState(false);
  return (
    <div className="grid max-w-2xl gap-5">
      <PageTitle>{done ? t('verified') : t('verifyTitle')}</PageTitle>
      {done ? (
        <div>
          <Button variant="primary" onClick={onAnother}>
            {t('another')}
          </Button>
        </div>
      ) : (
        <>
          <p className="text-muted">{t('verifyHelp')}</p>
          <Field
            label={t('evidence')}
            required
            error={tried && !evidence.trim() ? { message: 'required' } : undefined}
          >
            <TextArea value={evidence} onChange={(e) => setEvidence(e.target.value)} />
          </Field>
          <div>
            <Button
              variant="primary"
              busy={verify.isPending}
              onClick={() => {
                setTried(true);
                if (evidence.trim())
                  verify.mutate(
                    { method: 'manual', evidence: evidence.trim() },
                    {
                      onSuccess: () => {
                        toast(t('verified'));
                        setDone(true);
                      },
                    },
                  );
              }}
            >
              {t('verify')}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
