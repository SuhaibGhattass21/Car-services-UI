'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useWord } from '@/shared/i18n/word';
import { Button } from '@/shared/ui/button';
import { Money, Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { StatusBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import { type Policy, policiesQuery, policyQuery, useApprovePolicy, useRetirePolicy } from '../api';
import { diffValues } from '../rules';

/** `*_minor` values are amounts in piastres; everything else is shown as it is stored. */
function Value({ path, value }: { path: string; value: unknown }) {
  const t = useTranslations('catalog.policies');
  const word = useWord();
  if (value === undefined) return <span className="text-muted">{t('noValue')}</span>;
  if (path.endsWith('_minor') && typeof value === 'number') return <Money minor={value} />;
  if (path === 'rate' && typeof value === 'number')
    return <span className="ltr-data">{`${+(value * 100).toFixed(2)}%`}</span>;
  if (typeof value === 'string') return word(value);
  if (Array.isArray(value) && value.every((x) => typeof x === 'string')) return value.map(word).join(' · ');
  return <Ref>{JSON.stringify(value)}</Ref>;
}

export function PolicyDetail({ id }: { id: string }) {
  const word = useWord();
  const t = useTranslations('catalog.policies');
  const toast = useToast();
  const policy = useQuery(policyQuery(id));
  const all = useQuery(policiesQuery());
  const [dialog, setDialog] = useState<'approve' | 'retire' | null>(null);
  return (
    <QueryView query={policy} empty={t('none')}>
      {(p) => {
        const active = all.data?.items.find(
          (x) => x.family === p.family && x.scope === p.scope && x.state === 'approved' && x.id !== p.id,
        );
        const changes = diffValues(active?.values, p.values);
        const entries = Object.entries((p.values ?? {}) as Record<string, unknown>);
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={`${word(p.family)} · ${word(p.scope)}`}
              status={
                <>
                  <StatusBadge entity="policy" state={p.state} />
                  <span>{`${t('revision')} ${p.revision}`}</span>
                </>
              }
              at={p.updated_at}
              primary={
                p.state === 'draft' ? (
                  <Button variant="primary" onClick={() => setDialog('approve')}>
                    {t('approve')}
                  </Button>
                ) : undefined
              }
              actions={
                p.state !== 'retired'
                  ? [{ id: 'retire', label: t('retire'), onSelect: () => setDialog('retire'), danger: true }]
                  : []
              }
            />
            <Section title={t('values')}>
              {entries.length ? (
                <Facts
                  items={entries.map(([k, v]) => ({ label: word(k), value: <Value path={k} value={v} /> }))}
                />
              ) : (
                <p className="text-muted">{t('noValue')}</p>
              )}
            </Section>
            {p.state === 'draft' && (
              <Section title={t('compare')}>
                {!active ? (
                  <p className="text-muted">{t('noCompare')}</p>
                ) : changes.length === 0 ? (
                  <p className="text-muted">{t('noChanges')}</p>
                ) : (
                  <table className="stack w-full text-start" aria-label={t('compare')}>
                    <thead>
                      <tr className="text-sm text-muted">
                        <th className="p-2 text-start font-semibold">{t('field')}</th>
                        <th className="p-2 text-start font-semibold">{t('before')}</th>
                        <th className="p-2 text-start font-semibold">{t('after')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {changes.map((c) => (
                        <tr key={c.path} className="border-t border-line">
                          <th scope="row" className="p-2 text-start font-normal">
                            {word(c.path)}
                          </th>
                          <td data-label={t('before')} className="p-2">
                            <Value path={c.path} value={c.before} />
                          </td>
                          <td data-label={t('after')} className="p-2 font-semibold">
                            <Value path={c.path} value={c.now} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Section>
            )}
            {dialog === 'approve' && (
              <Act p={p} kind="approve" onClose={() => setDialog(null)} onDone={() => toast(t('approved'))} />
            )}
            {dialog === 'retire' && (
              <Act
                p={p}
                kind="retire"
                onClose={() => setDialog(null)}
                onDone={() => toast(t('retired'))}
                replacement={!!active}
              />
            )}
          </div>
        );
      }}
    </QueryView>
  );
}

function Act({
  p,
  kind,
  onClose,
  onDone,
  replacement,
}: {
  p: Policy;
  kind: 'approve' | 'retire';
  onClose: () => void;
  onDone: () => void;
  replacement?: boolean;
}) {
  const t = useTranslations('catalog.policies');
  const approve = useApprovePolicy(p);
  const retire = useRetirePolicy(p);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(kind === 'approve' ? 'approveTitle' : 'retireTitle')}
      facts={[
        { label: t('family'), value: p.family },
        { label: t('scope'), value: p.scope },
        { label: t('revision'), value: p.revision },
        { label: 'v', value: p.version },
      ]}
      confirm={t(kind)}
      danger={kind === 'retire'}
      reason={{ label: t('reason'), required: true }}
      command={kind === 'approve' ? approve : retire}
      input={(reason) => ({ reason })}
      onDone={onDone}
    >
      <p className="text-sm text-muted">{kind === 'approve' ? t('approveHelp') : t('retireWarn')}</p>
      {kind === 'retire' && replacement === false && p.state === 'approved' && (
        <p role="note" className="rounded-md bg-waiting-bg p-3 text-sm text-waiting-fg">
          {t('retireWarn')}
        </p>
      )}
    </Decision>
  );
}
