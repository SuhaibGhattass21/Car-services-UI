'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';
import type { Locale } from '@/shared/i18n/config';
import { Word } from '@/shared/i18n/word';
import { formatInt } from '@/shared/lib/money';
import { Named, useNames } from '@/shared/names/named';
import { RecordPicker } from '@/shared/pickers/record-picker';
import { Button } from '@/shared/ui/button';
import { DecimalInput, Select, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import {
  type MovementKind,
  type PurchaseLine,
  balanceQuery,
  movementsQuery,
  purchaseLinesQuery,
  useMove,
} from '../api';
import { defaultsOf, marks, movementKinds, needsOriginal, needsReason, reversible } from '../rules';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Bay({ name, n, bay }: { name: string; n: number; bay: 'stock' | 'work' | 'gone' }) {
  return (
    <div className="grid gap-1">
      <span className="text-sm font-semibold">
        {name}: {n}
      </span>
      <span className="flex min-h-4 flex-wrap gap-1" aria-hidden>
        {Array.from({ length: marks(n) }, (_, i) => (
          <span key={`${n}-${i}`} className="unit-mark" data-bay={bay} />
        ))}
      </span>
    </div>
  );
}

function Record({ line, onClose }: { line: PurchaseLine; onClose: () => void }) {
  const t = useTranslations('procurement.moves');
  const locale = useLocale() as Locale;
  const toast = useToast();
  const move = useMove(line.id);
  const history = useQuery(movementsQuery(line.id));
  const [kind, setKind] = useState<MovementKind>('receive');
  const [qty, setQty] = useState('');
  const [work, setWork] = useState('');
  const [original, setOriginal] = useState('');
  const [reason, setReason] = useState('');
  const [files, setFiles] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const way = defaultsOf(kind);
  const issues = reversible(history.data?.items ?? []);
  const nameOf = useNames(issues.map((m) => m.work));
  const ready =
    Number(qty) > 0 &&
    !busy &&
    (!needsOriginal(kind) || !!original) &&
    (!needsReason(kind) || !!reason.trim()) &&
    (kind !== 'issue' || uuid.test(work.trim()));
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('recordTitle')}
      facts={[
        { label: t('line'), value: line.description },
        { label: t('unit'), value: line.unit },
      ]}
      confirm={t('record')}
      command={move}
      input={() => ({
        kind,
        qty: Number(qty),
        source: way.source,
        destination: way.destination,
        ...(uuid.test(work.trim()) ? { work: work.trim() } : {}),
        ...(needsOriginal(kind) && original ? { original } : {}),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
        ...(files.length ? { evidence: files } : {}),
      })}
      ready={ready}
      blocker={({ code }) => (code === 'insufficient' ? t('refused') : <Word code={code} />)}
      onDone={() => toast(t('done'))}
    >
      <Field label={t('kind')} required>
        <Select
          bare
          value={kind}
          onChange={(k) => setKind(k as MovementKind)}
          options={movementKinds.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
        />
      </Field>
      <Field label={t('qty')} required>
        <DecimalInput value={qty} onChange={setQty} />
      </Field>
      {(kind === 'issue' || kind === 'reverse_issue') && (
        <Field label={t('work')} hint={t('workHelp')} required={kind === 'issue'}>
          <RecordPicker kind="work" value={work} onChange={setWork} />
        </Field>
      )}
      {needsOriginal(kind) && (
        <Field label={t('original')} required>
          <Select
            bare
            value={original}
            onChange={setOriginal}
            options={issues.map((m) => ({
              value: m.id,
              label: `${formatInt(m.qty, locale)} · ${m.work ? nameOf(m.work) : m.id.slice(0, 8)}`,
            }))}
          />
        </Field>
      )}
      {needsReason(kind) && (
        <Field label={t('reason')} required>
          <TextInput value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      )}
      <div className="grid gap-1">
        <span className="text-sm font-semibold">{t('evidence')}</span>
        <EvidencePicker
          label={t('evidence')}
          purpose="movement"
          target={line.id}
          value={files}
          onChange={setFiles}
          onBusyChange={setBusy}
        />
      </div>
    </Decision>
  );
}

function Line({ line }: { line: PurchaseLine }) {
  const t = useTranslations('procurement.moves');
  const locale = useLocale() as Locale;
  const balance = useQuery(balanceQuery(line.id));
  const history = useQuery(movementsQuery(line.id));
  const [open, setOpen] = useState(false);
  return (
    <Section title={line.description} action={<Button onClick={() => setOpen(true)}>{t('record')}</Button>}>
      <QueryView query={balance} empty={t('noHistory')}>
        {(b) => (
          <div className="grid gap-3">
            <Facts
              items={[
                { label: t('received'), value: formatInt(b.received, locale) },
                { label: t('issued'), value: formatInt(b.issued, locale) },
                { label: t('returned'), value: formatInt(b.returned, locale) },
                { label: t('available'), value: formatInt(b.available, locale) },
              ]}
            />
            <div className="grid gap-3 md:grid-cols-3" aria-label={t('line')}>
              <Bay name={t('bays.stock')} n={b.available} bay="stock" />
              <Bay name={t('bays.work')} n={b.issued} bay="work" />
              <Bay name={t('bays.gone')} n={b.returned} bay="gone" />
            </div>
          </div>
        )}
      </QueryView>
      <h3 className="text-sm font-semibold">{t('history')}</h3>
      <QueryView query={history} empty={t('noHistory')}>
        {(page) => (
          <ul className="grid gap-1 text-sm">
            {page.items.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface p-2"
              >
                <span>
                  {t(`kinds.${m.kind}`)} · {formatInt(m.qty, locale)}
                  {m.original && (
                    <>
                      {' '}
                      · {t('pointsAt')} <Named id={m.original} />
                    </>
                  )}
                </span>
                <Age at={m.occurred} />
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {open && <Record line={line} onClose={() => setOpen(false)} />}
    </Section>
  );
}

export function MovementsPage({ purchase }: { purchase: string }) {
  const t = useTranslations('procurement.moves');
  const lines = useQuery(purchaseLinesQuery(purchase));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        <Button asChild>
          <Link href={`/procurement/orders/${purchase}` as Route}>{t('back')}</Link>
        </Button>
      </div>
      <QueryView query={lines} empty={t('noLines')}>
        {(page) => page.items.map((l) => <Line key={l.id} line={l} />)}
      </QueryView>
    </div>
  );
}
