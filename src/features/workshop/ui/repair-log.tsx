'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Locale } from '@/shared/i18n/config';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import { Word } from '@/shared/i18n/word';
import { formatInt } from '@/shared/lib/money';
import { Named } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, DecimalInput, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge, ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type RepairLog,
  balanceQuery,
  consumptionsQuery,
  repairLogsQuery,
  useConsume,
  useWriteLog,
  workOrderQuery,
} from '../api';

const tone = { pass: 'success', fail: 'danger', na: 'neutral' } as const;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Entry({ work }: { work: string }) {
  const t = useTranslations('workshop.log');
  const toast = useToast();
  const write = useWriteLog();
  const [v, setV] = useState({
    performed: '',
    tests: '',
    result: 'pass' as RepairLog['result'],
    outcome: '',
  });
  const [completed, setCompleted] = useState<string | null>(null);
  const [files, setFiles] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const ready = !!v.performed.trim() && !!v.tests.trim() && !!completed && !busy;
  return (
    <Section title={t('add')}>
      <form
        noValidate
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          write.mutate(
            {
              work,
              performed: v.performed.trim(),
              tests: v.tests.trim(),
              result: v.result,
              completed: completed!,
              ...(v.outcome.trim() ? { outcome: v.outcome.trim() } : {}),
            },
            {
              onSuccess: () => {
                toast(t('added'));
                setV({ performed: '', tests: '', result: 'pass', outcome: '' });
                setCompleted(null);
                setFiles([]);
              },
            },
          );
        }}
      >
        <Field label={t('performed')} required>
          <TextArea value={v.performed} onChange={(e) => setV({ ...v, performed: e.target.value })} />
        </Field>
        <Field label={t('tests')} required>
          <TextArea value={v.tests} onChange={(e) => setV({ ...v, tests: e.target.value })} />
        </Field>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t('result')} required>
            <Select
              bare
              value={v.result}
              onChange={(r) => setV({ ...v, result: r as RepairLog['result'] })}
              options={(['pass', 'fail', 'na'] as const).map((r) => ({ value: r, label: t(`results.${r}`) }))}
            />
          </Field>
          <Field label={t('completed')} required>
            <DateTimeInput value={completed} onChange={setCompleted} />
          </Field>
        </div>
        <Field label={t('outcome')}>
          <TextArea value={v.outcome} onChange={(e) => setV({ ...v, outcome: e.target.value })} />
        </Field>
        <div className="grid gap-1">
          <span className="text-sm font-semibold">{t('evidence')}</span>
          <EvidencePicker
            label={t('evidence')}
            purpose="repair_log"
            target={work}
            value={files}
            onChange={setFiles}
            onBusyChange={setBusy}
          />
        </div>
        <div>
          <Button type="submit" variant="primary" busy={write.isPending} disabled={!ready}>
            {t('add')}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function Use({ work, onClose }: { work: string; onClose: () => void }) {
  const t = useTranslations('workshop.log');
  const locale = useLocale() as Locale;
  const toast = useToast();
  const consume = useConsume();
  const [v, setV] = useState({ description: '', unit: '', movement: '', line: '' });
  const [qty, setQty] = useState('');
  const [checked, setChecked] = useState('');
  const balance = useQuery({ ...balanceQuery(checked), enabled: uuid.test(checked) });
  const n = Number(qty);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('useTitle')}
      facts={[{ label: t('order'), value: <Named id={work} /> }]}
      confirm={t('use')}
      command={consume}
      input={() => ({
        work,
        description: v.description.trim(),
        qty: n,
        unit: v.unit.trim(),
        ...(uuid.test(v.movement.trim()) ? { movement: v.movement.trim() } : {}),
      })}
      ready={!!v.description.trim() && !!v.unit.trim() && n > 0}
      blocker={({ code }) => (code === 'over_issued' ? t('overIssued') : <Word code={code} />)}
      onDone={() => toast(t('usedDone'))}
    >
      <Field label={t('description')} required>
        <TextInput value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('qty')} required>
          <DecimalInput value={qty} onChange={setQty} />
        </Field>
        <Field label={t('unit')} required>
          <TextInput value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} />
        </Field>
      </div>
      <Field label={t('movement')} hint={t('movementHelp')}>
        <RecordPicker kind="movement" value={v.movement} onChange={(movement) => setV({ ...v, movement })} />
      </Field>
      <Field label={t('line')} hint={t('lineHelp')}>
        <div className="flex gap-2">
          <RecordPicker kind="line" value={v.line} onChange={(line) => setV({ ...v, line })} />
          <Button
            type="button"
            disabled={!uuid.test(v.line.trim())}
            onClick={() => setChecked(v.line.trim())}
          >
            {t('check')}
          </Button>
        </div>
      </Field>
      {balance.data && (
        <p role="status" className="text-sm font-semibold">
          {t('left', {
            available: formatInt(balance.data.available, locale),
            received: formatInt(balance.data.received, locale),
            issued: formatInt(balance.data.issued, locale),
            returned: formatInt(balance.data.returned, locale),
          })}
        </p>
      )}
    </Decision>
  );
}

export function RepairLogPage({ work }: { work: string }) {
  const t = useTranslations('workshop.log');
  const locale = useLocale() as Locale;
  const order = useQuery(workOrderQuery(work));
  const logs = useQuery(repairLogsQuery(work));
  const used = useQuery(consumptionsQuery(work));
  const [using, setUsing] = useState(false);
  return (
    <QueryView query={order} empty={t('noEntries')}>
      {(w) => (
        <div className="grid gap-6">
          <RecordHeader
            reference={w.ref}
            subject={w.job}
            status={<StatusBadge entity="work_order" state={w.state} />}
            at={w.updated_at}
          />
          <Section title={t('entries')}>
            <QueryView query={logs} empty={t('noEntries')}>
              {(page) => (
                <ul className="grid gap-2">
                  {page.items.map((l) => (
                    <li key={l.id} className="grid gap-1 rounded-md border border-line bg-surface p-3">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{l.performed}</span>
                        <ToneBadge tone={tone[l.result]}>{t(`results.${l.result}`)}</ToneBadge>
                      </span>
                      <span className="text-sm text-muted">
                        {t('tests')}: {l.tests}
                      </span>
                      {l.outcome && <span className="text-sm">{l.outcome}</span>}
                      <span className="text-sm text-muted">
                        <Age at={l.completed} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Section>
          <Entry work={work} />
          <Section title={t('used')} action={<Button onClick={() => setUsing(true)}>{t('use')}</Button>}>
            <QueryView query={used} empty={t('noUsed')}>
              {(page) => (
                <ul className="grid gap-2">
                  {page.items.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                    >
                      <span>{c.description}</span>
                      <span className="font-semibold">
                        {formatInt(c.qty, locale)} {c.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Section>
          {using && <Use work={work} onClose={() => setUsing(false)} />}
        </div>
      )}
    </QueryView>
  );
}
