'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { Named } from '@/shared/names/named';
import { LookupPicker, MakeModelPicker } from '@/shared/pickers/pickers';
import { toE164 } from '@/shared/lib/phone';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select, TextArea, TextInput } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Facts, RecordHeader, Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  type Provider,
  commercialQuery,
  compatibilitiesQuery,
  providerQuery,
  providersQuery,
  useAddCompatibility,
  useAddProvider,
} from '../api';
import { byKind, capabilitiesOf, kinds, mayReadCommercial, mayWrite } from '../rules';

function Add({ onClose }: { onClose: () => void }) {
  const t = useTranslations('procurement');
  const toast = useToast();
  const add = useAddProvider();
  const [v, setV] = useState({
    name: '',
    kind: 'workshop' as Provider['kind'],
    internal: false,
    phone: '',
    address: '',
    capabilities: '',
    contactName: '',
    contactPhone: '',
    availability: '',
  });
  const phone = toE164(v.phone);
  return (
    <Decision
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('addTitle')}
      facts={[]}
      confirm={t('add')}
      command={add}
      input={() => ({
        name: v.name.trim(),
        kind: v.kind,
        internal: v.internal,
        phone: phone!,
        address: v.address.trim(),
        active: true,
        capabilities: v.capabilities
          .split('\n')
          .map((c) => c.trim())
          .filter(Boolean),
        contacts: {
          people: v.contactName.trim()
            ? [{ name: v.contactName.trim(), phone: toE164(v.contactPhone) ?? v.contactPhone.trim() }]
            : [],
        },
        ...(v.availability.trim() ? { availability: v.availability.trim() } : {}),
      })}
      ready={!!v.name.trim() && !!phone && !!v.address.trim()}
      onDone={() => toast(t('added'))}
    >
      <Field label={t('name')} required>
        <TextInput value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label={t('kind')} required>
        <Select
          bare
          value={v.kind}
          onChange={(k) => setV({ ...v, kind: k as Provider['kind'] })}
          options={kinds.map((k) => ({ value: k, label: t(`kindOne.${k}`) }))}
        />
      </Field>
      <Checkbox
        label={t('internal')}
        checked={v.internal}
        onChange={(internal) => setV({ ...v, internal })}
      />
      <Field label={t('phone')} required>
        <TextInput dir="ltr" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
      </Field>
      <Field label={t('address_')} required>
        <TextInput value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} />
      </Field>
      <Field label={t('capabilities')} hint={t('capabilitiesHelp')}>
        <TextArea value={v.capabilities} onChange={(e) => setV({ ...v, capabilities: e.target.value })} />
      </Field>
      <Field label={t('contactName')} hint={t('contactsHelp')}>
        <TextInput value={v.contactName} onChange={(e) => setV({ ...v, contactName: e.target.value })} />
      </Field>
      <Field label={t('contactPhone')}>
        <TextInput
          dir="ltr"
          value={v.contactPhone}
          onChange={(e) => setV({ ...v, contactPhone: e.target.value })}
        />
      </Field>
      <Field label={t('availability')}>
        <TextInput value={v.availability} onChange={(e) => setV({ ...v, availability: e.target.value })} />
      </Field>
    </Decision>
  );
}

export function PartnersPage() {
  const t = useTranslations('procurement');
  const roles = useSession().roles;
  const query = useQuery(providersQuery());
  const [adding, setAdding] = useState(false);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle>{t('title')}</PageTitle>
        {mayWrite(roles) && (
          <Button variant="primary" onClick={() => setAdding(true)}>
            {t('add')}
          </Button>
        )}
      </div>
      <p className="text-muted">{t('help')}</p>
      <QueryView query={query} empty={t('empty')}>
        {(page) =>
          byKind(page.items).map((g) => (
            <Section key={g.kind} title={t(`kinds.${g.kind}`)}>
              <ul className="grid gap-2">
                {g.items.map((p) => (
                  <li
                    key={p.id}
                    className="openable flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-3"
                  >
                    <span className="grid gap-1">
                      <Link href={`/procurement/partners/${p.id}` as Route} className="font-semibold">
                        {p.name}
                      </Link>
                      <span className="text-sm text-muted">
                        {capabilitiesOf(p.capabilities).join(' · ') || t('none')}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <ToneBadge tone={p.internal ? 'success' : 'neutral'}>
                        {p.internal ? t('internal') : t('external')}
                      </ToneBadge>
                      {!p.active && <ToneBadge tone="danger">{t('inactive')}</ToneBadge>}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          ))
        }
      </QueryView>
      {adding && <Add onClose={() => setAdding(false)} />}
    </div>
  );
}

function Compat({ provider, write }: { provider: string; write: boolean }) {
  const t = useTranslations('procurement');
  const toast = useToast();
  const list = useQuery(compatibilitiesQuery(provider));
  const add = useAddCompatibility(provider);
  const [adding, setAdding] = useState(false);
  const [mm, setMm] = useState<{ make: string | null; model: string | null }>({ make: null, model: null });
  const [category, setCategory] = useState<string | null>(null);
  const [spec, setSpec] = useState('');
  return (
    <Section
      title={t('compat')}
      action={write ? <Button onClick={() => setAdding(true)}>{t('addCompat')}</Button> : undefined}
    >
      <QueryView query={list} empty={t('noCompat')}>
        {(page) => (
          <ul className="grid gap-1 text-sm">
            {page.items.map((c) => (
              <li key={c.id} className="flex gap-2">
                <Named id={c.make} />
                {c.model && <Named id={c.model} />}
                {c.specification && <span className="text-muted">{c.specification}</span>}
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      {adding && (
        <Decision
          open
          onOpenChange={setAdding}
          title={t('addCompat')}
          facts={[]}
          confirm={t('addCompat')}
          command={add}
          input={() => ({
            make: mm.make!,
            ...(mm.model ? { model: mm.model } : {}),
            ...(category ? { category } : {}),
            ...(spec.trim() ? { specification: spec.trim() } : {}),
          })}
          ready={!!mm.make}
          onDone={() => toast(t('compatAdded'))}
        >
          <MakeModelPicker value={mm} onChange={setMm} />
          <Field label={t('category')}>
            <LookupPicker family="category" value={category} onChange={setCategory} />
          </Field>
          <Field label={t('specification')}>
            <TextInput value={spec} onChange={(e) => setSpec(e.target.value)} />
          </Field>
        </Decision>
      )}
    </Section>
  );
}

function Commercial({ id }: { id: string }) {
  const t = useTranslations('procurement');
  const query = useQuery(commercialQuery(id));
  return (
    <Section title={t('commercial')}>
      <p className="text-sm text-muted">{t('commercialHelp')}</p>
      <QueryView query={query} empty={t('none')}>
        {(c) => (
          <Facts
            items={[
              { label: t('pricing'), value: c.pricing ?? t('none') },
              { label: t('terms'), value: c.terms ?? t('none') },
              {
                label: t('contract'),
                value: c.contract ? <Named id={c.contract} /> : t('noContract'),
              },
            ]}
          />
        )}
      </QueryView>
    </Section>
  );
}

export function PartnerPage({ id }: { id: string }) {
  const t = useTranslations('procurement');
  const roles = useSession().roles;
  const provider = useQuery(providerQuery(id));
  return (
    <QueryView query={provider} empty={t('empty')}>
      {(p) => (
        <div className="grid gap-6">
          <RecordHeader
            reference={p.name}
            status={
              <ToneBadge tone={p.active ? 'success' : 'danger'}>
                {p.active ? t('active') : t('inactive')}
              </ToneBadge>
            }
            at={p.updated_at}
          />
          <Section title={t(`kindOne.${p.kind}`)}>
            <Facts
              items={[
                { label: t('kind'), value: t(`kindOne.${p.kind}`) },
                { label: t('internal'), value: p.internal ? t('internal') : t('external') },
                { label: t('phone'), value: <Ref>{p.phone}</Ref> },
                { label: t('address'), value: p.address },
                ...(p.availability ? [{ label: t('availability'), value: p.availability }] : []),
                { label: t('capabilities'), value: capabilitiesOf(p.capabilities).join(' · ') || t('none') },
              ]}
            />
            <p className="text-sm text-muted">{t('noLogin')}</p>
          </Section>
          {roles.includes('Proc') && <Compat provider={p.id} write={mayWrite(roles)} />}
          {mayReadCommercial(roles) && <Commercial id={p.id} />}
        </div>
      )}
    </QueryView>
  );
}
