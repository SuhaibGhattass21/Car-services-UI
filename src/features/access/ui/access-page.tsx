'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Adding } from '@/shared/ui/adding';
import { Button } from '@/shared/ui/button';
import { Checkbox, Select, TextInput } from '@/shared/ui/controls';
import { Ref } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { useToast } from '@/shared/ui/toast';
import {
  type GrantRule,
  type Role,
  departmentsQuery,
  grantRulesQuery,
  rolesQuery,
  useCreateDepartment,
  useCreateGrantRule,
  useCreateRole,
  useSetGrants,
} from '../api';
import { grantChange, groupByModule } from '../rules';

const scopes = ['own', 'assigned', 'department', 'related', 'organization'] as const;

function AddDepartment() {
  const t = useTranslations('access.settings');
  const toast = useToast();
  const create = useCreateDepartment();
  const [v, setV] = useState({ code: '', en: '', ar: '' });
  const [tried, setTried] = useState(false);
  const bad = (x: string) => (tried && !x.trim() ? { message: 'required' } : undefined);
  return (
    <Adding label={t('addDepartment')} primary={false}>
      {(close) => (
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!v.code.trim() || !v.en.trim() || !v.ar.trim()) return;
            create.mutate(
              { code: v.code.trim(), name_en: v.en.trim(), name_ar: v.ar.trim(), active: true },
              {
                onSuccess: () => {
                  close();
                  toast(t('saved'));
                  setV({ code: '', en: '', ar: '' });
                  setTried(false);
                },
              },
            );
          }}
        >
          <Field label={t('code')} required error={bad(v.code)}>
            <TextInput dir="ltr" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value })} />
          </Field>
          <Field label={t('nameEn')} required error={bad(v.en)}>
            <TextInput dir="ltr" value={v.en} onChange={(e) => setV({ ...v, en: e.target.value })} />
          </Field>
          <Field label={t('nameAr')} required error={bad(v.ar)}>
            <TextInput dir="rtl" value={v.ar} onChange={(e) => setV({ ...v, ar: e.target.value })} />
          </Field>
          <div className="">
            <Button type="submit" variant="primary" busy={create.isPending}>
              {t('addDepartment')}
            </Button>
          </div>
        </form>
      )}
    </Adding>
  );
}

function AddRole({ departments }: { departments: { id: string; name_en: string; name_ar: string }[] }) {
  const t = useTranslations('access.settings');
  const locale = useLocale();
  const toast = useToast();
  const create = useCreateRole();
  const [v, setV] = useState({ code: '', label: '', department: '' });
  const [tried, setTried] = useState(false);
  const bad = (x: string) => (tried && !x.trim() ? { message: 'required' } : undefined);
  return (
    <Adding label={t('addRole')} primary={false}>
      {(close) => (
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!v.code.trim() || !v.label.trim()) return;
            create.mutate(
              {
                code: v.code.trim(),
                label: v.label.trim(),
                active: true,
                ...(v.department ? { department: v.department } : {}),
              },
              {
                onSuccess: () => {
                  close();
                  toast(t('saved'));
                  setV({ code: '', label: '', department: '' });
                  setTried(false);
                },
              },
            );
          }}
        >
          <Field label={t('code')} required error={bad(v.code)}>
            <TextInput dir="ltr" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value })} />
          </Field>
          <Field label={t('label')} required error={bad(v.label)}>
            <TextInput value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} />
          </Field>
          <Field label={t('department')}>
            <Select
              value={v.department}
              onChange={(d) => setV({ ...v, department: d })}
              placeholder={t('noDept')}
              options={departments.map((d) => ({
                value: d.id,
                label: locale === 'ar' ? d.name_ar : d.name_en,
              }))}
            />
          </Field>
          <div className="">
            <Button type="submit" variant="primary" busy={create.isPending}>
              {t('addRole')}
            </Button>
          </div>
        </form>
      )}
    </Adding>
  );
}

function Grants({ role }: { role: Role }) {
  const t = useTranslations('access.settings');
  const toast = useToast();
  const rules = useQuery(grantRulesQuery(role.id));
  const add = useCreateGrantRule();
  const set = useSetGrants(role);
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [review, setReview] = useState(false);
  const [op, setOp] = useState('');
  const [scope, setScope] = useState<GrantRule['scope']>('own');
  const items = rules.data?.items ?? [];
  const current = items.filter((r) => r.active).map((r) => r.id);
  const next = chosen ?? current;
  const change = grantChange(current, next);
  const dirty = change.added.length + change.removed.length > 0;
  const name = (id: string) => items.find((r) => r.id === id)?.operation ?? id;
  return (
    <Section title={`${t('grants')} · ${role.label}`}>
      <QueryView query={rules} empty={t('noRules')}>
        {() => (
          <div className="grid gap-4">
            {groupByModule(items).map(({ module, items: group }) => (
              <fieldset key={module} className="grid gap-1 rounded-md border border-line p-3">
                <legend className="px-1 text-sm font-semibold" dir="ltr">
                  {module}
                </legend>
                {group.map((r) => (
                  <Checkbox
                    key={r.id}
                    label={`${r.operation} · ${t(`scopes.${r.scope}`)}`}
                    checked={next.includes(r.id)}
                    onChange={(on) => setChosen(on ? [...next, r.id] : next.filter((x) => x !== r.id))}
                  />
                ))}
              </fieldset>
            ))}
          </div>
        )}
      </QueryView>
      <div className="grid gap-3 border-t border-line pt-4 md:grid-cols-[1fr_12rem_auto] md:items-end">
        <Field label={t('operation')}>
          <TextInput dir="ltr" value={op} onChange={(e) => setOp(e.target.value)} placeholder="GET /jobs" />
        </Field>
        <Field label={t('scope')}>
          <Select
            bare
            value={scope}
            onChange={(s) => setScope(s as GrantRule['scope'])}
            options={scopes.map((s) => ({ value: s, label: t(`scopes.${s}`) }))}
          />
        </Field>
        <Button
          disabled={!op.trim()}
          busy={add.isPending}
          onClick={() =>
            add.mutate(
              { role: role.id, operation: op.trim(), scope, active: true },
              {
                onSuccess: () => {
                  toast(t('ruleAdded'));
                  setOp('');
                },
              },
            )
          }
        >
          {t('addRule')}
        </Button>
      </div>
      <div>
        <Button variant="primary" disabled={!dirty} onClick={() => setReview(true)}>
          {t('review')}
        </Button>
        {!dirty && <span className="ms-3 text-sm text-muted">{t('nothing')}</span>}
      </div>
      {review && (
        <Decision
          open
          onOpenChange={setReview}
          title={t('reviewTitle', { role: role.label })}
          facts={[
            { label: t('added'), value: change.added.length ? change.added.map(name).join(', ') : t('none') },
            {
              label: t('removed'),
              value: change.removed.length ? change.removed.map(name).join(', ') : t('none'),
            },
            { label: 'v', value: role.version },
          ]}
          confirm={t('apply')}
          danger
          reason={{ label: t('reason'), required: true }}
          command={set}
          input={(reason) => ({ grants: next, reason })}
          onDone={() => {
            toast(t('applied'));
            setChosen(null);
          }}
        >
          <p role="note" className="rounded-md bg-waiting-bg p-3 text-sm text-waiting-fg">
            {t('signedOut')}
          </p>
        </Decision>
      )}
    </Section>
  );
}

export function AccessPage() {
  const t = useTranslations('access.settings');
  const locale = useLocale();
  const departments = useQuery(departmentsQuery());
  const roles = useQuery(rolesQuery());
  const [picked, setPicked] = useState<string | null>(null);
  const role = roles.data?.items.find((r) => r.id === picked);
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section title={t('departments')} action={<AddDepartment />}>
          <QueryView query={departments} empty={t('noDept')}>
            {(page) => (
              <ul className="grid gap-1">
                {page.items.map((d) => (
                  <li
                    key={d.id}
                    className="flex justify-between rounded-md border border-line bg-surface px-4 py-2"
                  >
                    <span className="font-semibold">{locale === 'ar' ? d.name_ar : d.name_en}</span>
                    <Ref className="text-sm text-muted">{d.code.replaceAll('_', ' ')}</Ref>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Section>
        <Section title={t('roles')} action={<AddRole departments={departments.data?.items ?? []} />}>
          <QueryView query={roles} empty={t('noRules')}>
            {(page) => (
              <ul className="grid gap-1">
                {page.items.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-pressed={r.id === picked}
                      onClick={() => setPicked(r.id)}
                      className="flex w-full justify-between rounded-md border border-line bg-surface px-4 py-2 text-start hover:bg-accent-soft aria-pressed:bg-accent-soft"
                    >
                      <span className="font-semibold">{r.label}</span>
                      <span className="text-sm text-muted" dir="ltr">
                        {r.code}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Section>
      </div>
      {role ? <Grants key={role.id} role={role} /> : <p className="text-muted">{t('pickRole')}</p>}
    </div>
  );
}
