'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ApiProblem } from '@/shared/api/problem';
import { PartnerPicker } from '@/shared/pickers/pickers';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, MoneyInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Age, Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Diagnosis,
  diagnosesQuery,
  technicalReviewQuery,
  useCreateDiagnosis,
  useDecideDiagnosis,
  useReviseDiagnosis,
  useSubmitDiagnosis,
} from '../api';
import { componentsOf, diagnosisAction, versionsOf } from '../rules';

function Write({ work, onClose }: { work: string; onClose: () => void }) {
  const t = useTranslations('diagnosis');
  const toast = useToast();
  const create = useCreateDiagnosis();
  const [v, setV] = useState({
    form: '',
    symptoms: '',
    findings: '',
    proposed: '',
    severity: '',
    components: '',
    notes: '',
  });
  const [labor, setLabor] = useState<number | null>(null);
  const [eta, setEta] = useState<string | null>(null);
  const [workshop, setWorkshop] = useState<string | null>(null);
  const text = (k: keyof typeof v) => ({
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setV({ ...v, [k]: e.target.value }),
  });
  const ok =
    !!v.form.trim() &&
    !!v.symptoms.trim() &&
    !!v.findings.trim() &&
    !!v.proposed.trim() &&
    !!v.severity.trim() &&
    labor !== null &&
    !!eta;
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('writeTitle')}
      facts={[{ label: t('title'), value: <Ref>{work.slice(0, 8)}</Ref> }]}
      confirm={t('write')}
      command={create}
      input={() => ({
        work,
        form: v.form.trim(),
        symptoms: v.symptoms.trim(),
        findings: v.findings.trim(),
        proposed: v.proposed.trim(),
        severity: v.severity.trim(),
        components: v.components
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        labor: labor ?? 0,
        eta: eta!,
        ...(workshop ? { workshop } : {}),
        ...(v.notes.trim() ? { notes: v.notes.trim() } : {}),
      })}
      ready={ok}
      onDone={() => toast(t('saved'))}
    >
      <Field label={t('form')} required>
        <TextInput dir="ltr" {...text('form')} />
      </Field>
      <Field label={t('symptoms')} required>
        <TextArea {...text('symptoms')} />
      </Field>
      <Field label={t('findings')} required>
        <TextArea {...text('findings')} />
      </Field>
      <Field label={t('componentsInput')}>
        <TextInput {...text('components')} />
      </Field>
      <Field label={t('proposed')} required>
        <TextArea {...text('proposed')} />
      </Field>
      <div className="sm:grid-cols-2 grid gap-3">
        <Field label={t('laborInput')} required>
          <MoneyInput value={labor} onChange={setLabor} />
        </Field>
        <Field label={t('severity')} required>
          <TextInput {...text('severity')} />
        </Field>
        <Field label={t('etaInput')} required>
          <DateTimeInput value={eta} onChange={setEta} />
        </Field>
        <Field label={t('workshop')}>
          <PartnerPicker value={workshop} onChange={setWorkshop} />
        </Field>
      </div>
      <Field label={t('notes')}>
        <TextArea {...text('notes')} />
      </Field>
    </Decision>
  );
}

function Revise({ d, onClose }: { d: Diagnosis; onClose: () => void }) {
  const t = useTranslations('diagnosis');
  const toast = useToast();
  const revise = useReviseDiagnosis(d);
  const [form, setForm] = useState('');
  const [findings, setFindings] = useState(d.findings);
  const [proposed, setProposed] = useState(d.proposed);
  const [labor, setLabor] = useState<number | null>(null);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('reviseTitle')}
      facts={[
        { label: t('version', { n: 1 }), value: <StatusBadge entity="diagnosis" state={d.state} /> },
        { label: 'v', value: d.version },
      ]}
      confirm={t('revise')}
      reason={{ label: t('reason'), required: true }}
      command={revise}
      input={(reason) => ({
        form: form.trim(),
        findings: findings.trim(),
        proposed: proposed.trim(),
        labor: labor ?? 0,
        reason,
      })}
      ready={!!form.trim() && !!findings.trim() && !!proposed.trim() && labor !== null}
      onDone={() => toast(t('revised'))}
    >
      <p className="text-sm text-muted">{t('reviseHelp')}</p>
      <Field label={t('form')} required>
        <TextInput dir="ltr" value={form} onChange={(e) => setForm(e.target.value)} />
      </Field>
      <Field label={t('findings')} required>
        <TextArea value={findings} onChange={(e) => setFindings(e.target.value)} />
      </Field>
      <Field label={t('proposed')} required>
        <TextArea value={proposed} onChange={(e) => setProposed(e.target.value)} />
      </Field>
      <Field label={t('laborInput')} required>
        <MoneyInput value={labor} onChange={setLabor} />
      </Field>
    </Decision>
  );
}

function Submit({ d, onClose }: { d: Diagnosis; onClose: () => void }) {
  const t = useTranslations('diagnosis');
  const toast = useToast();
  const submit = useSubmitDiagnosis(d);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('submitTitle')}
      facts={[
        { label: t('severity'), value: d.severity },
        { label: 'v', value: d.version },
      ]}
      confirm={t('submit')}
      command={submit}
      input={() => undefined}
      onDone={() => toast(t('submitted'))}
    >
      <p className="text-sm text-muted">{t('submitHelp')}</p>
    </Decision>
  );
}

function DecideIt({
  d,
  onClose,
}: {
  d: Diagnosis | { id: string; version: number; severity?: string };
  onClose: () => void;
}) {
  const t = useTranslations('diagnosis');
  const toast = useToast();
  const decide = useDecideDiagnosis(d);
  const [choice, setChoice] = useState<'validate' | 'return' | 'reassign'>('validate');
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('decideTitle')}
      facts={[{ label: 'v', value: d.version }]}
      confirm={t(choice)}
      reason={{ label: t('reason'), required: choice !== 'validate' }}
      command={decide}
      input={(reason) => ({ decision: choice, ...(reason ? { reason } : {}) })}
      onDone={() => toast(t('decided'))}
    >
      <Field label={t('decision')} required>
        <Select
          bare
          value={choice}
          onChange={(c) => setChoice(c as 'validate')}
          options={(['validate', 'return', 'reassign'] as const).map((c) => ({ value: c, label: t(c) }))}
        />
      </Field>
    </Decision>
  );
}

function Version({ d, n, roles }: { d: Diagnosis; n: number; roles: string[] }) {
  const t = useTranslations('diagnosis');
  const [dialog, setDialog] = useState<'submit' | 'decide' | 'revise' | null>(null);
  const action = diagnosisAction(d.state, roles);
  const comps = componentsOf(d);
  return (
    <li className="grid gap-3 rounded-card border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          {t('version', { n })} <StatusBadge entity="diagnosis" state={d.state} />
        </h3>
        {action && (
          <Button variant="primary" onClick={() => setDialog(action)}>
            {t(action === 'decide' ? 'decideTitle' : action)}
          </Button>
        )}
      </div>
      <Facts
        items={[
          { label: t('symptoms'), value: d.symptoms },
          { label: t('findings'), value: d.findings },
          {
            label: t('components'),
            value: comps.length ? comps.join(', ') : <span className="text-muted">{t('noComponents')}</span>,
          },
          { label: t('proposed'), value: d.proposed },
          { label: t('severity'), value: d.severity },
          { label: t('labor'), value: <Money minor={d.labor} /> },
          { label: t('eta'), value: <Age at={d.eta} /> },
          ...(d.notes ? [{ label: t('notes'), value: d.notes }] : []),
        ]}
      />
      {dialog === 'submit' && <Submit d={d} onClose={() => setDialog(null)} />}
      {dialog === 'decide' && <DecideIt d={d} onClose={() => setDialog(null)} />}
      {dialog === 'revise' && <Revise d={d} onClose={() => setDialog(null)} />}
    </li>
  );
}

/** Operations' view: the technical review, never the labour cost and never the full record. */
function Review({ id }: { id: string }) {
  const t = useTranslations('diagnosis');
  const review = useQuery(technicalReviewQuery(id));
  const [open, setOpen] = useState(false);
  return (
    <QueryView query={review} empty={t('none')}>
      {(r) => (
        <Section title={t('title')}>
          <p className="text-sm text-muted">{t('supervisorNote')}</p>
          <Facts
            items={[
              { label: t('state'), value: <StatusBadge entity="diagnosis" state={r.state} /> },
              { label: t('findings'), value: r.findings },
              { label: t('components'), value: componentsOf(r).join(', ') || t('noComponents') },
              { label: t('proposed'), value: r.proposed },
              { label: t('severity'), value: r.severity },
            ]}
          />
          {r.state === 'submitted' && (
            <div>
              <Button variant="primary" onClick={() => setOpen(true)}>
                {t('decideTitle')}
              </Button>
            </div>
          )}
          {open && <DecideIt d={{ id, version: 0 }} onClose={() => setOpen(false)} />}
        </Section>
      )}
    </QueryView>
  );
}

export function DiagnosisPage({ work }: { work: string }) {
  const t = useTranslations('diagnosis');
  const roles = useSession().roles;
  const list = useQuery(diagnosesQuery(work));
  const [typed, setTyped] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const author = roles.includes('Technical') || roles.includes('Workshop');
  const denied = list.error instanceof ApiProblem && list.error.status === 403;
  if (denied || (roles.includes('Ops') && !author))
    return (
      <div className="grid gap-4">
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        {picked ? (
          <Review id={picked} />
        ) : (
          <Section title={t('title')}>
            <p className="text-sm text-muted">{t('pickDiagnosis')}</p>
            <div className="flex flex-wrap items-end gap-3">
              <Field label={t('diagnosisId')}>
                <TextInput dir="ltr" value={typed} onChange={(e) => setTyped(e.target.value)} />
              </Field>
              <Button disabled={!typed.trim()} onClick={() => setPicked(typed.trim())}>
                {t('open')}
              </Button>
            </div>
          </Section>
        )}
      </div>
    );
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{t('title')}</h1>
        {author && (
          <Button variant="primary" onClick={() => setWriting(true)}>
            {t('write')}
          </Button>
        )}
      </div>
      <QueryView query={list} empty={t('none')}>
        {(page) => (
          <section aria-label={t('versions')} className="grid gap-3">
            <h2 className="text-xl font-semibold">{t('versions')}</h2>
            <ul className="grid gap-3">
              {versionsOf(page.items).map((d, i) => (
                <Version key={d.id} d={d} n={i + 1} roles={roles} />
              ))}
            </ul>
          </section>
        )}
      </QueryView>
      {writing && <Write work={work} onClose={() => setWriting(false)} />}
    </div>
  );
}
