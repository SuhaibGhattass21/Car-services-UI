'use client';

import { useQuery } from '@tanstack/react-query';
import { Check, Circle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { Named } from '@/shared/names/named';
import { LookupPicker, MakeModelPicker } from '@/shared/pickers/pickers';
import { Button } from '@/shared/ui/button';
import { DecimalInput } from '@/shared/ui/controls';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Service,
  bundleItemsQuery,
  eligibilitiesQuery,
  policiesQuery,
  serviceQuery,
  templatesQuery,
  useActivateService,
  useAddBundleItem,
  useAddEligibility,
  useRetireService,
} from '../api';
import { isReady, readiness } from '../rules';

function Checklist({ items, ready }: { items: { gap: string; ok: boolean }[]; ready: boolean }) {
  const t = useTranslations('catalog.services');
  return (
    <ol aria-label={t('readiness')} className="relative grid gap-4">
      <span aria-hidden className="absolute inset-y-3 start-[11px] w-0.5 bg-line" />
      <span
        aria-hidden
        className={cn(
          'absolute start-[11px] top-3 w-0.5 origin-top bg-action transition-transform duration-(--travel) ease-brand',
          ready ? 'bottom-3 scale-y-100' : 'bottom-3 scale-y-0',
        )}
      />
      {items.map((i) => (
        <li key={i.gap} className="relative flex items-center gap-3">
          <span
            className={cn(
              'z-10 grid size-6 place-items-center rounded-full border-2 bg-surface',
              i.ok ? 'border-action bg-action text-on-action' : 'border-line-strong text-line-strong',
            )}
          >
            {i.ok ? (
              <Check aria-hidden className="size-3.5" strokeWidth={3} />
            ) : (
              <Circle aria-hidden className="size-2.5" />
            )}
          </span>
          <span className={i.ok ? '' : 'font-semibold'}>
            {t(`gap.${i.gap as 'workflow'}`)}
            <span className="ms-2 text-sm font-normal text-muted">{i.ok ? t('done') : t('todo')}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function ServiceDetail({ id }: { id: string }) {
  const t = useTranslations('catalog.services');
  const locale = useLocale();
  const toast = useToast();
  const service = useQuery(serviceQuery(id));
  const templates = useQuery(templatesQuery(undefined, 'all-for-services'));
  const policies = useQuery(policiesQuery());
  const elig = useQuery(eligibilitiesQuery(id));
  const bundles = useQuery(bundleItemsQuery(id));
  const [dialog, setDialog] = useState<'activate' | 'retire' | null>(null);
  return (
    <QueryView query={service} empty={t('empty')}>
      {(s) => {
        const list = readiness(
          s,
          templates.data?.items ?? [],
          policies.data?.items ?? [],
          elig.data?.items.length ?? 0,
        );
        const ready = isReady(list);
        return (
          <div className="grid gap-6">
            <RecordHeader
              reference={locale === 'ar' ? s.name_ar : s.name_en}
              subject={s.id}
              status={
                <ToneBadge tone={s.active ? 'success' : 'neutral'}>
                  {s.active ? t('active') : t('inactive')}
                </ToneBadge>
              }
              at={s.updated_at}
              primary={
                !s.active ? (
                  <Button variant="primary" disabled={!ready} onClick={() => setDialog('activate')}>
                    {t('activate')}
                  </Button>
                ) : undefined
              }
              actions={
                s.active
                  ? [{ id: 'retire', label: t('retire'), onSelect: () => setDialog('retire'), danger: true }]
                  : []
              }
            />
            <Section title={t('readiness')}>
              <Checklist items={list} ready={ready} />
            </Section>
            <Section title={t('title')}>
              <Facts
                items={[
                  { label: t('priority'), value: t(`priorities.${s.priority}`) },
                  { label: t('priceMode'), value: t(`modes.${s.price_mode}`) },
                  { label: t('revision'), value: s.revision },
                  { label: t('active'), value: s.active ? t('active') : t('inactive') },
                ]}
              />
            </Section>
            <Section title={t('eligibility')}>
              <QueryView query={elig} empty={t('noElig')}>
                {(page) => (
                  <ul className="grid gap-1">
                    {page.items.map((e) => (
                      <li key={e.id} className="rounded-md border border-line bg-surface px-4 py-2 text-sm">
                        <Named id={e.make} /> · {e.model ? <Named id={e.model} /> : t('anyModel')} ·{' '}
                        {e.from_year || e.to_year
                          ? t('years', { from: e.from_year ?? '…', to: e.to_year ?? '…' })
                          : t('anyYear')}
                      </li>
                    ))}
                  </ul>
                )}
              </QueryView>
              <AddEligibility service={s.id} />
            </Section>
            <Section title={t('bundles')}>
              <p className="text-sm text-muted">{t('bundlesHelp')}</p>
              <QueryView query={bundles} empty={t('noBundles')}>
                {(page) => (
                  <ul className="grid gap-1">
                    {page.items.map((b) => (
                      <li key={b.id} className="rounded-md border border-line bg-surface px-4 py-2 text-sm">
                        <Named id={b.bundle} />
                      </li>
                    ))}
                  </ul>
                )}
              </QueryView>
              <AddBundle service={s.id} onDone={() => toast(t('bundleAdded'))} />
            </Section>
            {dialog === 'activate' && (
              <Act
                s={s}
                kind="activate"
                onClose={() => setDialog(null)}
                onDone={() => toast(t('activated'))}
              />
            )}
            {dialog === 'retire' && (
              <Act s={s} kind="retire" onClose={() => setDialog(null)} onDone={() => toast(t('retired'))} />
            )}
          </div>
        );
      }}
    </QueryView>
  );
}

function AddEligibility({ service }: { service: string }) {
  const t = useTranslations('catalog.services');
  const toast = useToast();
  const add = useAddEligibility();
  const [v, setV] = useState<{ make: string | null; model: string | null }>({ make: null, model: null });
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  return (
    <div className="grid gap-3 border-t border-line pt-4">
      <h3 className="font-semibold">{t('addElig')}</h3>
      <MakeModelPicker value={v} onChange={setV} />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t('from')}>
          <DecimalInput value={from} onChange={setFrom} />
        </Field>
        <Field label={t('to')}>
          <DecimalInput value={to} onChange={setTo} />
        </Field>
      </div>
      <div>
        <Button
          disabled={!v.make}
          busy={add.isPending}
          onClick={() =>
            add.mutate(
              {
                service,
                make: v.make!,
                ...(v.model ? { model: v.model } : {}),
                ...(from ? { from_year: Number(from) } : {}),
                ...(to ? { to_year: Number(to) } : {}),
              },
              { onSuccess: () => toast(t('eligAdded')) },
            )
          }
        >
          {t('addElig')}
        </Button>
      </div>
    </div>
  );
}

function AddBundle({ service, onDone }: { service: string; onDone: () => void }) {
  const t = useTranslations('catalog.services');
  const add = useAddBundleItem();
  const [bundle, setBundle] = useState<string | null>(null);
  return (
    <div className="grid gap-3 border-t border-line pt-4">
      <Field label={t('bundle')}>
        <LookupPicker family="bundle" value={bundle} onChange={setBundle} />
      </Field>
      <div>
        <Button
          disabled={!bundle}
          busy={add.isPending}
          onClick={() => add.mutate({ bundle: bundle!, service }, { onSuccess: onDone })}
        >
          {t('addBundle')}
        </Button>
      </div>
    </div>
  );
}

function Act({
  s,
  kind,
  onClose,
  onDone,
}: {
  s: Service;
  kind: 'activate' | 'retire';
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useTranslations('catalog.services');
  const activate = useActivateService(s);
  const retire = useRetireService(s);
  const facts = [
    { label: t('code'), value: s.code },
    { label: t('revision'), value: s.revision },
    { label: 'v', value: s.version },
  ];
  const help = <p className="text-sm text-muted">{t(kind === 'activate' ? 'activateHelp' : 'retireHelp')}</p>;
  return kind === 'activate' ? (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('activateTitle')}
      facts={facts}
      confirm={t('activate')}
      command={activate}
      input={() => undefined}
      onDone={onDone}
    >
      {help}
    </Decision>
  ) : (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('retireTitle')}
      facts={facts}
      confirm={t('retire')}
      danger
      reason={{ label: t('reason'), required: true }}
      command={retire}
      input={(reason) => ({ reason })}
      onDone={onDone}
    >
      {help}
    </Decision>
  );
}
