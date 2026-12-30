'use client';

import { useTranslations } from 'next-intl';
import { target, useVersionOf } from '@/shared/api/version';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import type { Locale } from '@/shared/i18n/config';
import { useWord } from '@/shared/i18n/word';
import { formatDateTime } from '@/shared/lib/time';
import { Button } from '@/shared/ui/button';
import { Checkbox, Combobox, DateTimeInput, TextArea } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import { usePublishMilestone } from '../api';
import { bothLanguages, signature } from '../rules';

function Card({
  lang,
  message,
  eta,
  names,
}: {
  lang: 'ar' | 'en';
  message: string;
  eta: string | null;
  names: string[];
}) {
  const t = useTranslations('updates');
  const locale = (lang === 'ar' ? 'ar' : 'en') as Locale;
  return (
    <div
      lang={lang}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="grid gap-2 rounded-card border border-line bg-surface p-4 shadow-card"
    >
      <h3 className="text-sm font-semibold text-muted">{t(lang === 'ar' ? 'previewAr' : 'previewEn')}</h3>
      <p className="text-lg">{message.trim() || '…'}</p>
      {eta && <p className="text-sm">{t('etaLine', { time: formatDateTime(eta, locale) })}</p>}
      <p className="text-sm text-muted">
        {names.length ? t('evidenceList', { names: names.join(', ') }) : t('noEvidence')}
      </p>
    </div>
  );
}

/** A message in both languages, previewed as the customer will read it, then published on purpose. */
/** The news a customer usually gets. Another short code can still be typed. */
const milestones = [
  'team_on_the_way',
  'arrived',
  'picked_up',
  'diagnosis_done',
  'waiting_part_update',
  'repair_started',
  'repair_done',
  'on_the_way_back',
];

export function Updates({ job, jobRef }: { job: string; jobRef: string }) {
  const word = useWord();
  const t = useTranslations('updates');
  const toast = useToast();
  const [v, setV] = useState({ code: '', ar: '', en: '' });
  const [eta, setEta] = useState<string | null>(null);
  const [files, setFiles] = useState<{ id: string; name: string }[]>([]);
  const [ids, setIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const [again, setAgain] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; version: number } | null>(null);
  const jobVersion = useVersionOf(job, target.job);
  const publish = usePublishMilestone(job, jobVersion, (r) => setReceipt({ id: r.id, version: r.version }));
  const body = {
    code: v.code.trim(),
    message_ar: v.ar.trim(),
    message_en: v.en.trim(),
    ...(eta ? { eta } : {}),
    ...(ids.length ? { evidence: ids } : {}),
  };
  const sig = signature({ code: v.code, message_ar: v.ar, message_en: v.en, eta, evidence: ids });
  const repeat = last === sig;
  const names = files.filter((f) => ids.includes(f.id)).map((f) => f.name);
  if (receipt)
    return (
      <Section title={t('receipt')}>
        <p role="status" className="font-semibold">
          {t('published')}
        </p>
        <p className="text-sm text-muted">
          {t('receiptRef')}: <Ref>{receipt.id}</Ref> · {t('receiptVersion')}: {receipt.version}
        </p>
        <p className="text-sm text-muted">{t('noHistory')}</p>
        <div>
          <Button onClick={() => setReceipt(null)}>{t('another')}</Button>
        </div>
      </Section>
    );
  return (
    <div className="grid gap-6">
      <p role="note" className="rounded-md bg-accent-soft p-3 text-sm">
        {t('standing')}
      </p>
      <Section title={t('title')}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={t('code')}
            required
            hint={t('codeHelp')}
            error={tried && !v.code.trim() ? { message: 'required' } : undefined}
          >
            <Combobox
              free
              value={v.code}
              onChange={(code) => setV({ ...v, code: code ?? '' })}
              options={milestones.map((m) => ({ value: m, label: word(m) }))}
            />
          </Field>
          <Field label={t('eta')}>
            <DateTimeInput value={eta} onChange={setEta} />
          </Field>
          <Field label={t('ar')} required error={tried && !v.ar.trim() ? { message: 'required' } : undefined}>
            <TextArea dir="rtl" lang="ar" value={v.ar} onChange={(e) => setV({ ...v, ar: e.target.value })} />
          </Field>
          <Field label={t('en')} required error={tried && !v.en.trim() ? { message: 'required' } : undefined}>
            <TextArea dir="ltr" lang="en" value={v.en} onChange={(e) => setV({ ...v, en: e.target.value })} />
          </Field>
        </div>
        <div className="grid gap-1">
          <span className="text-sm font-semibold">{t('evidence')}</span>
          <EvidencePicker
            label={t('evidence')}
            purpose="milestone"
            target={job}
            value={ids}
            onChange={setIds}
            onBusyChange={setBusy}
            onFilesChange={setFiles}
          />
        </div>
      </Section>
      <Section title={t('preview')}>
        <div className="grid gap-4 md:grid-cols-2">
          <Card lang="ar" message={v.ar} eta={eta} names={names} />
          <Card lang="en" message={v.en} eta={eta} names={names} />
        </div>
        {tried && !bothLanguages({ message_ar: v.ar, message_en: v.en }) && (
          <p role="alert" className="text-sm text-danger-fg">
            {t('needBoth')}
          </p>
        )}
        <div>
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => {
              setTried(true);
              if (bothLanguages({ message_ar: v.ar, message_en: v.en }) && v.code.trim()) {
                setAgain(false);
                setOpen(true);
              }
            }}
          >
            {t('publish')}
          </Button>
        </div>
      </Section>
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('publishTitle')}
          facts={[
            { label: t('job'), value: <Ref>{jobRef}</Ref> },
            { label: t('code'), value: word(body.code) },
          ]}
          confirm={t('publish')}
          command={publish}
          input={() => body}
          ready={!repeat || again}
          onDone={() => {
            toast(t('published'));
            setLast(sig);
          }}
        >
          <p className="text-sm text-muted">{t('facts')}</p>
          {names.length > 0 && <p className="text-sm">{t('evidenceList', { names: names.join(', ') })}</p>}
          {repeat && (
            <div role="alert" className="grid gap-2 rounded-md bg-waiting-bg p-3 text-waiting-fg">
              <p>{t('again')}</p>
              <Checkbox label={t('againCheck')} checked={again} onChange={setAgain} />
            </div>
          )}
        </Decision>
      )}
    </div>
  );
}
