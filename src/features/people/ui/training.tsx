'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import type { Locale } from '@/shared/i18n/config';
import { formatDate } from '@/shared/lib/time';
import { StaffPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateInput, DateTimeInput, Select, TextInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Evaluation,
  type Training,
  evaluationsQuery,
  staffListQuery,
  trainingsQuery,
  useAddTraining,
  useVerifyTraining,
  useWriteEvaluation,
} from '../api';
import {
  canVerify,
  expiryFirst,
  groupBy,
  isExpired,
  mayEvaluate,
  mayManageTraining,
  provisionalPeriod,
} from '../rules';

const categories = ['onboarding', 'training', 'certificate', 'qualification'] as const;

function Add({ onClose }: { onClose: () => void }) {
  const t = useTranslations('people.training');
  const toast = useToast();
  const add = useAddTraining();
  const [staff, setStaff] = useState<string | null>(null);
  const [v, setV] = useState({ category: 'certificate' as Training['category'], skill: '', trainer: '' });
  const [completed, setCompleted] = useState<string | null>(null);
  const [expires, setExpires] = useState<string | null>(null);
  const [proof, setProof] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('addTitle')}
      facts={[]}
      confirm={t('add')}
      command={add}
      input={() => ({
        staff: staff!,
        category: v.category,
        skill: v.skill.trim(),
        ...(v.trainer.trim() ? { trainer: v.trainer.trim() } : {}),
        ...(completed ? { completed } : {}),
        ...(expires ? { expires } : {}),
        ...(proof[0] ? { proof: proof[0] } : {}),
      })}
      ready={!!staff && !!v.skill.trim() && !busy}
      onDone={() => toast(t('added'))}
    >
      <Field label={t('person')} required>
        <StaffPicker value={staff} onChange={setStaff} />
      </Field>
      <Field label={t('category')} required>
        <Select
          bare
          value={v.category}
          onChange={(c) => setV({ ...v, category: c as Training['category'] })}
          options={categories.map((c) => ({ value: c, label: t(`categories.${c}`) }))}
        />
      </Field>
      <Field label={t('skill')} required>
        <TextInput value={v.skill} onChange={(e) => setV({ ...v, skill: e.target.value })} />
      </Field>
      <Field label={t('trainer')}>
        <TextInput value={v.trainer} onChange={(e) => setV({ ...v, trainer: e.target.value })} />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('completed')}>
          <DateTimeInput value={completed} onChange={setCompleted} />
        </Field>
        <Field label={t('expires')}>
          <DateTimeInput value={expires} onChange={setExpires} />
        </Field>
      </div>
      <div className="grid gap-1">
        <span className="text-sm font-semibold">{t('proof')}</span>
        <EvidencePicker
          label={t('upload')}
          purpose="training_proof"
          value={proof}
          onChange={setProof}
          onBusyChange={setBusy}
        />
      </div>
    </Decision>
  );
}

function Verify({ tr, onClose }: { tr: Training; onClose: () => void }) {
  const t = useTranslations('people.training');
  const toast = useToast();
  const verify = useVerifyTraining(tr);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('verifyTitle')}
      facts={[
        { label: t('skill'), value: tr.skill },
        { label: 'v', value: tr.version },
      ]}
      confirm={t('verify')}
      command={verify}
      input={() => undefined}
      onDone={() => toast(t('verified'))}
    >
      <p className="text-sm text-muted">{t('verifyHelp')}</p>
    </Decision>
  );
}

export function TrainingPage() {
  const t = useTranslations('people.training');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const list = useQuery(trainingsQuery());
  const people = useQuery(staffListQuery(undefined, 'training'));
  const [by, setBy] = useState<'person' | 'skill'>('person');
  const [adding, setAdding] = useState(false);
  const [verifying, setVerifying] = useState<Training | null>(null);
  const name = (id: string) => people.data?.items.find((p) => p.id === id)?.full_name ?? id.slice(0, 8);
  const [now] = useState(() => Date.now());
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayManageTraining(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('add')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <Field label={t('view')} filter>
        <Select
          bare
          value={by}
          onChange={(v) => setBy(v as 'person' | 'skill')}
          options={[
            { value: 'person', label: t('byPerson') },
            { value: 'skill', label: t('bySkill') },
          ]}
        />
      </Field>
      <QueryView query={list} empty={t('empty')}>
        {(page) =>
          groupBy(expiryFirst(page.items), (x) => (by === 'person' ? name(x.staff) : x.skill)).map((g) => (
            <Section key={g.key} title={g.key}>
              <ul className="grid gap-2">
                {g.items.map((x) => {
                  const gone = isExpired(x, now);
                  return (
                    <li key={x.id} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">
                          {by === 'person' ? x.skill : name(x.staff)} · {t(`categories.${x.category}`)}
                        </span>
                        <ToneBadge tone={gone ? 'danger' : x.state === 'verified' ? 'success' : 'waiting'}>
                          {gone ? t('states.expired') : t(`states.${x.state}`)}
                        </ToneBadge>
                      </div>
                      <p className="text-sm text-muted">
                        {x.expires ? `${t('expires')}: ${formatDate(x.expires, locale)}` : t('noExpiry')} ·{' '}
                        {x.proof ? t('proof') : t('noProof')}
                      </p>
                      {gone && <p className="text-sm">{t('expiredNote')}</p>}
                      {mayManageTraining(roles) && x.state === 'completed' && (
                        <div className="grid gap-1">
                          {!canVerify(x) && <p className="text-sm text-muted">{t('needsProof')}</p>}
                          <div>
                            <Button size="sm" disabled={!canVerify(x)} onClick={() => setVerifying(x)}>
                              {t('verify')}
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          ))
        }
      </QueryView>
      {adding && <Add onClose={() => setAdding(false)} />}
      {verifying && <Verify tr={verifying} onClose={() => setVerifying(null)} />}
    </div>
  );
}

function Write({ onClose }: { onClose: () => void }) {
  const t = useTranslations('people.evaluations');
  const toast = useToast();
  const write = useWriteEvaluation();
  const [staff, setStaff] = useState<string | null>(null);
  const [v, setV] = useState({ starts: '', ends: '', comments: '' });
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('newTitle')}
      facts={[]}
      confirm={t('new')}
      command={write}
      input={() => ({ staff: staff!, starts: v.starts, ends: v.ends, comments: v.comments.trim() })}
      ready={!!staff && !!v.starts && !!v.ends && !!v.comments.trim()}
      onDone={() => toast(t('written'))}
    >
      <Field label={t('person')} required>
        <StaffPicker value={staff} onChange={setStaff} />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('starts')} required>
          <DateInput value={v.starts} onChange={(starts) => setV({ ...v, starts })} />
        </Field>
        <Field label={t('ends')} required>
          <DateInput value={v.ends} onChange={(ends) => setV({ ...v, ends })} />
        </Field>
      </div>
      <Field label={t('comments')} required>
        <TextInput value={v.comments} onChange={(e) => setV({ ...v, comments: e.target.value })} />
      </Field>
    </Decision>
  );
}

export function EvaluationsPage() {
  const t = useTranslations('people.evaluations');
  const locale = useLocale() as Locale;
  const roles = useSession().roles;
  const list = useQuery(evaluationsQuery());
  const people = useQuery(staffListQuery(undefined, 'evaluations'));
  const [writing, setWriting] = useState(false);
  const name = (id: string) => people.data?.items.find((p) => p.id === id)?.full_name ?? id.slice(0, 8);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayEvaluate(roles) && (
          <Button variant="primary" onClick={() => setWriting(true)}>
            {t('new')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <QueryView query={list} empty={t('empty')}>
        {(page) => (
          <ul className="grid gap-3">
            {page.items.map((e: Evaluation) => (
              <li
                key={e.id}
                className="grid gap-3 rounded-md border border-line bg-surface p-4 md:grid-cols-2"
              >
                <div className="grid gap-1">
                  <span className="font-semibold">{name(e.staff)}</span>
                  <span className="text-sm text-muted">
                    {formatDate(e.starts, locale)} {'→'} {formatDate(e.ends, locale)}
                  </span>
                  <span className="text-sm text-muted">
                    {t('measured')}: <strong>{e.task_count}</strong>
                  </span>
                  <ToneBadge tone={provisionalPeriod(e, today) ? 'waiting' : 'success'}>
                    {provisionalPeriod(e, today) ? t('provisional') : t('final')}
                  </ToneBadge>
                  <span className="text-xs text-muted">{t('measuredHelp')}</span>
                </div>
                <div className="grid gap-1">
                  <span className="text-sm font-semibold">{t('words')}</span>
                  <p>{e.comments}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {writing && <Write onClose={() => setWriting(false)} />}
    </div>
  );
}
