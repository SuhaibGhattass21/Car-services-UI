'use client';

import { useQuery } from '@tanstack/react-query';
import { target, useVersionOf } from '@/shared/api/version';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { Word } from '@/shared/i18n/word';
import { cn } from '@/shared/lib/cn';
import { Named } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, DecimalInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { useUnsavedGuard } from '@/shared/ui/unsaved';
import {
  type Handover,
  handoverQuery,
  handoversQuery,
  linkedJobsQuery,
  packetQuery,
  signaturesQuery,
  useCreateHandover,
  useSeal,
} from '../api';
import { VerifyPanel } from './verification';
import { mayChange, sealNeeds, seats, stampOf } from '../rules';

const kinds = ['pickup', 'workshop', 'partner', 'internal', 'return'] as const;
const sections = ['exterior', 'interior', 'damage', 'belongings', 'keys'] as const;
const tone = { waiting: 'waiting', signed: 'success', invalid: 'danger' } as const;

export function HandoverList({ custody }: { custody: string }) {
  const t = useTranslations('custody.handover');
  const roles = useSession().roles;
  const list = useQuery(handoversQuery(custody));
  return (
    <Section
      title={t('list')}
      action={
        mayChange(roles) ? (
          <Button asChild>
            <Link href={`/custody/${custody}/handover/new` as Route}>{t('new')}</Link>
          </Button>
        ) : undefined
      }
    >
      <QueryView query={list} empty={t('noList')}>
        {(page) => (
          <ul className="grid gap-2">
            {page.items.map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
              >
                <span className="grid">
                  <span className="font-semibold">{t(`kinds.${h.kind}`)}</span>
                  <span className="text-sm text-muted">
                    {h.location} · <Age at={h.captured} />
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <StatusBadge entity="handover" state={h.state} />
                  <Link className="text-sm underline" href={`/handovers/${h.id}` as Route}>
                    {t('open')}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
    </Section>
  );
}

export function NewHandover({ custody }: { custody: string }) {
  const t = useTranslations('custody.handover');
  const toast = useToast();
  const router = useRouter();
  const jobs = useQuery(linkedJobsQuery(custody));
  const custodyVersion = useVersionOf(custody, target.custody);
  const create = useCreateHandover(custody, custodyVersion);
  const [v, setV] = useState({
    job: '',
    kind: 'pickup' as Handover['kind'],
    from: '',
    to: '',
    location: '',
    lat: '',
    lon: '',
    mileage: '',
    fuel: '',
    exception: '',
    note: '',
  });
  const [text, setText] = useState<Record<(typeof sections)[number], string>>({
    exterior: '',
    interior: '',
    damage: '',
    belongings: '',
    keys: '',
  });
  const [captured, setCaptured] = useState<string | null>(null);
  const [pin, setPin] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  useUnsavedGuard(!!(v.from || v.to || v.location || v.note || Object.values(text).some(Boolean)));
  const job = v.job || jobs.data?.items[0]?.id || '';
  const evidence = [...new Set(Object.values(photos).flat())];
  const ready = !!job && !!v.from.trim() && !!v.to.trim() && !!v.location.trim() && !!captured && !busy;
  const num = (s: string) => (s.trim() === '' ? undefined : Number(s));
  const body = () => ({
    job,
    kind: v.kind,
    from_party: v.from.trim(),
    to_party: v.to.trim(),
    location: v.location.trim(),
    captured: captured!,
    ...(pin ? { pin_at: pin } : {}),
    ...(num(v.lat) !== undefined && num(v.lon) !== undefined ? { lat: num(v.lat), lon: num(v.lon) } : {}),
    ...(num(v.mileage) !== undefined ? { mileage: num(v.mileage) } : {}),
    ...(num(v.fuel) !== undefined ? { fuel_pct: num(v.fuel) } : {}),
    ...Object.fromEntries(sections.filter((s) => text[s].trim()).map((s) => [s, text[s].trim()])),
    ...(v.note.trim() ? { note: v.note.trim() } : {}),
    ...(evidence.length ? { evidence } : {}),
    ...(v.exception.trim() ? { exception: v.exception.trim() } : {}),
  });
  return (
    <div className="grid gap-6">
      <PageTitle>{t('newTitle')}</PageTitle>
      <form
        noValidate
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          create.mutate(body(), {
            onSuccess: (r) => {
              toast(t('created'));
              router.push(`/handovers/${r.id}` as Route);
            },
          });
        }}
      >
        <Section title={t('title')}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t('job')} required>
              <Select
                bare
                value={job}
                onChange={(x) => setV({ ...v, job: x })}
                options={(jobs.data?.items ?? []).map((j) => ({ value: j.id, label: j.ref }))}
              />
            </Field>
            <Field label={t('kind')} required>
              <Select
                bare
                value={v.kind}
                onChange={(x) => setV({ ...v, kind: x as Handover['kind'] })}
                options={kinds.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
              />
            </Field>
            <Field label={t('from')} required>
              <TextInput value={v.from} onChange={(e) => setV({ ...v, from: e.target.value })} />
            </Field>
            <Field label={t('to')} required>
              <TextInput value={v.to} onChange={(e) => setV({ ...v, to: e.target.value })} />
            </Field>
            <Field label={t('location')} required>
              <TextInput value={v.location} onChange={(e) => setV({ ...v, location: e.target.value })} />
            </Field>
            <Field label={t('captured')} required>
              <DateTimeInput value={captured} onChange={setCaptured} />
            </Field>
          </div>
        </Section>
        <Section title={t('pin')}>
          <p className="text-sm text-muted">{t('pinHelp')}</p>
          <div className="grid gap-3 md:grid-cols-3">
            <Field label={t('pinAt')}>
              <DateTimeInput value={pin} onChange={setPin} />
            </Field>
            <Field label={t('lat')}>
              <DecimalInput value={v.lat} onChange={(x) => setV({ ...v, lat: x })} />
            </Field>
            <Field label={t('lon')}>
              <DecimalInput value={v.lon} onChange={(x) => setV({ ...v, lon: x })} />
            </Field>
          </div>
          <Field label={t('exception')} hint={t('exceptionHelp')}>
            <TextInput
              dir="ltr"
              value={v.exception}
              onChange={(e) => setV({ ...v, exception: e.target.value })}
            />
          </Field>
        </Section>
        <Section title={t('sections')}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label={t('mileage')}>
              <DecimalInput
                value={v.mileage}
                onChange={(x) => setV({ ...v, mileage: x.replace(/\..*/, '') })}
              />
            </Field>
            <Field label={t('fuel')}>
              <DecimalInput value={v.fuel} onChange={(x) => setV({ ...v, fuel: x.replace(/\..*/, '') })} />
            </Field>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {sections.map((s) => (
              <div key={s} className="grid content-start gap-2 rounded-md border border-line p-3">
                <Field label={t(s)}>
                  <TextArea value={text[s]} onChange={(e) => setText({ ...text, [s]: e.target.value })} />
                </Field>
                <EvidencePicker
                  label={`${t('photos')}: ${t(s)}`}
                  purpose="handover_evidence"
                  target={custody}
                  value={photos[s] ?? []}
                  onChange={(ids) => setPhotos({ ...photos, [s]: ids })}
                  onBusyChange={setBusy}
                />
              </div>
            ))}
          </div>
          <Field label={t('note')}>
            <TextArea value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
          </Field>
        </Section>
        <div>
          <Button type="submit" variant="primary" busy={create.isPending} disabled={!ready}>
            {t('create')}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Stamp({ digest, broken, fresh }: { digest?: string; broken: boolean; fresh?: boolean }) {
  const t = useTranslations('custody.handover');
  if (!digest) return null;
  return (
    <span className="grid gap-1">
      <span
        className={cn('seal-stamp w-fit')}
        data-broken={broken}
        data-fresh={fresh}
        aria-label={t('stamp')}
      >
        <span dir="ltr">{stampOf(digest)}</span>
      </span>
      {broken && <span className="text-sm text-danger-fg">{t('stampBroken')}</span>}
    </span>
  );
}

export function HandoverPage({ id }: { id: string }) {
  const t = useTranslations('custody.handover');
  const handover = useQuery(handoverQuery(id));
  return (
    <QueryView query={handover} empty={t('noList')}>
      {(h) => <HandoverView h={h} />}
    </QueryView>
  );
}

function HandoverView({ h }: { h: Handover }) {
  const t = useTranslations('custody.handover');
  const toast = useToast();
  const roles = useSession().roles;
  const id = h.id;
  const packet = useQuery({ ...packetQuery(id), enabled: h.state !== 'draft' });
  const signatures = useQuery({ ...signaturesQuery(id), enabled: h.state !== 'draft' });
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const [exception, setException] = useState('');
  const [evidence, setEvidence] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const seal = useSeal(h);
  const digest = packet.data?.digest ?? h.digest ?? undefined;
  const sigs = signatures.data?.items ?? [];
  const seatState = seats(sigs, digest);
  const broken = Object.values(seatState).includes('invalid');
  const missing = sealNeeds(h, { pin_at: pin, exception });
  return (
    <div className="grid gap-6">
      <RecordHeader
        reference={t(`kinds.${h.kind}`)}
        subject={h.job}
        status={<StatusBadge entity="handover" state={h.state} />}
        at={h.captured}
        primary={
          h.state === 'draft' && mayChange(roles) ? (
            <Button variant="primary" onClick={() => setOpen(true)}>
              {t('seal')}
            </Button>
          ) : undefined
        }
      >
        <Stamp digest={digest} broken={broken} fresh={h.state === 'pending'} />
      </RecordHeader>
      <Section title={t('title')}>
        <Facts
          items={[
            { label: t('from'), value: h.from_party },
            { label: t('to'), value: h.to_party },
            { label: t('location'), value: h.location },
            { label: t('captured'), value: <Age at={h.captured} /> },
            {
              label: t('pin'),
              value: h.pin_at ? (
                <span>
                  {t('withPin')} <Age at={h.pin_at} />
                </span>
              ) : (
                t('noPin')
              ),
            },
            {
              label: t('exception'),
              value: h.exception ? <Named id={h.exception} /> : t('noException'),
            },
            ...(h.verifier ? [{ label: t('verified'), value: <Named id={h.verifier} /> }] : []),
            ...(h.mileage != null ? [{ label: t('mileage'), value: h.mileage }] : []),
            ...(h.fuel_pct != null ? [{ label: t('fuel'), value: `${h.fuel_pct}%` }] : []),
            ...sections.flatMap((s) => (h[s] ? [{ label: t(s), value: h[s] }] : [])),
          ]}
        />
      </Section>
      {h.state !== 'draft' && (
        <Section title={t('signatures')}>
          <p className="text-sm text-muted">{t('signHelp')}</p>
          <dl className="grid gap-2 md:grid-cols-2">
            {(['customer', 'field'] as const).map((s) => (
              <div key={s} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                <dt className="font-semibold">{t(`seat.${s}`)}</dt>
                <dd className="grid gap-1">
                  <ToneBadge tone={tone[seatState[s]]}>{t(`seatState.${seatState[s]}`)}</ToneBadge>
                  {seatState[s] === 'invalid' && (
                    <span className="text-sm text-muted">{t('invalidHelp')}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      {h.state === 'pending' && mayChange(roles) && <VerifyPanel h={h} seats={seatState} />}
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('sealTitle')}
          facts={[
            { label: t('kind'), value: t(`kinds.${h.kind}`) },
            { label: t('location'), value: h.location },
            { label: t('pin'), value: h.pin_at ? t('withPin') : t('noPin') },
            { label: 'v', value: h.version },
          ]}
          confirm={t('seal')}
          command={seal}
          input={() => ({
            evidence,
            ...(pin ? { pin_at: pin } : {}),
            ...(exception.trim() ? { exception: exception.trim() } : {}),
          })}
          ready={!missing && !busy}
          blocker={({ code }) =>
            code === 'pin_required' || code === 'pin_stale' ? t('pinRefused') : <Word code={code} />
          }
          onDone={() => toast(t('sealed'))}
        >
          <p className="text-sm text-muted">{t('sealHelp')}</p>
          {missing && (
            <p role="note" className="text-sm text-danger-fg">
              {t('needsPin')}
            </p>
          )}
          {!h.pin_at && (
            <Field label={t('pinAt')}>
              <DateTimeInput value={pin} onChange={setPin} />
            </Field>
          )}
          {!h.exception && (
            <Field label={t('exception')} hint={t('exceptionHelp')}>
              <RecordPicker kind="exception" value={exception} onChange={setException} />
            </Field>
          )}
          <EvidencePicker
            label={t('photos')}
            purpose="handover_evidence"
            target={h.id}
            value={evidence}
            onChange={setEvidence}
            onBusyChange={setBusy}
          />
        </Decision>
      )}
    </div>
  );
}
