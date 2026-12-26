'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Named } from '@/shared/names/named';
import { staffQuery } from '@/shared/pickers/api';
import { StaffPicker } from '@/shared/pickers/pickers';
import { Button } from '@/shared/ui/button';
import { DateTimeInput, Select, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { Decision } from '@/shared/ui/decision';
import { Field } from '@/shared/ui/field';
import { PageTitle } from '@/shared/ui/page-title';
import { QueryView } from '@/shared/ui/query-view';
import { Section } from '@/shared/ui/record';
import { ToneBadge } from '@/shared/ui/status';
import { useToast } from '@/shared/ui/toast';
import {
  departmentsQuery,
  delegationsQuery,
  rolesQuery,
  staffRolesQuery,
  useDelegate,
  useDisableIdentity,
  useGiveRole,
  useInvite,
} from '../api';
import { activeAt } from '../rules';

function Invite() {
  const t = useTranslations('peopleAccess');
  const toast = useToast();
  const invite = useInvite();
  const [v, setV] = useState({ login: '', email: '', kind: 'staff' });
  const [tried, setTried] = useState(false);
  const bad = (x: string) => (tried && !x.trim() ? { message: 'required' } : undefined);
  return (
    <Section title={t('invite')}>
      <p className="text-sm text-muted">{t('inviteHelp')}</p>
      <form
        noValidate
        className="grid gap-3 md:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!v.login.trim() || !v.email.trim()) return;
          invite.mutate(
            { login: v.login.trim(), email: v.email.trim(), kind: v.kind as 'staff' },
            {
              onSuccess: () => {
                toast(t('invited'));
                setV({ login: '', email: '', kind: 'staff' });
                setTried(false);
              },
            },
          );
        }}
      >
        <Field label={t('login')} required error={bad(v.login)}>
          <TextInput dir="ltr" value={v.login} onChange={(e) => setV({ ...v, login: e.target.value })} />
        </Field>
        <Field label={t('email')} required error={bad(v.email)}>
          <TextInput
            type="email"
            dir="ltr"
            value={v.email}
            onChange={(e) => setV({ ...v, email: e.target.value })}
          />
        </Field>
        <Field label={t('kind')} required>
          <Select
            bare
            value={v.kind}
            onChange={(k) => setV({ ...v, kind: k })}
            options={(['staff', 'contractor'] as const).map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
          />
        </Field>
        <div className="md:col-span-3">
          <Button type="submit" variant="primary" busy={invite.isPending}>
            {t('sendInvite')}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function Status({ on }: { on: boolean }) {
  const t = useTranslations('peopleAccess');
  return <ToneBadge tone={on ? 'success' : 'neutral'}>{on ? t('active') : t('inactive')}</ToneBadge>;
}

function Roles() {
  const t = useTranslations('peopleAccess');
  const toast = useToast();
  const give = useGiveRole();
  const roles = useQuery(rolesQuery());
  const assigned = useQuery(staffRolesQuery());
  const [staff, setStaff] = useState<string | null>(null);
  const [role, setRole] = useState('');
  const [starts, setStarts] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  return (
    <Section title={t('roles')}>
      <QueryView query={assigned} empty={t('noRoles')}>
        {(page) => (
          <ul className="grid gap-1">
            {page.items.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-4 py-2 text-sm"
              >
                <span>
                  <Named id={r.staff} /> {'→'} <Named id={r.role} />
                </span>
                <span className="flex items-center gap-2">
                  <Age at={r.starts} />
                  <Status on={activeAt(r, now)} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      <div className="grid gap-3 border-t border-line pt-4 md:grid-cols-2">
        <Field label={t('person')} required>
          <StaffPicker value={staff} onChange={setStaff} />
        </Field>
        <Field label={t('role')} required>
          <Select
            value={role}
            onChange={setRole}
            options={(roles.data?.items ?? []).map((r) => ({ value: r.id, label: r.label }))}
          />
        </Field>
        <Field label={t('starts')} required>
          <DateTimeInput value={starts} onChange={setStarts} />
        </Field>
        <Field label={t('ends')}>
          <DateTimeInput value={ends} onChange={setEnds} />
        </Field>
        <div>
          <Button
            variant="primary"
            disabled={!staff || !role || !starts}
            busy={give.isPending}
            onClick={() =>
              give.mutate(
                { staff: staff!, role, starts: starts!, ...(ends ? { ends } : {}) },
                { onSuccess: () => toast(t('roleGiven')) },
              )
            }
          >
            {t('giveRole')}
          </Button>
        </div>
      </div>
    </Section>
  );
}

function Delegations() {
  const t = useTranslations('peopleAccess');
  const locale = useLocale();
  const toast = useToast();
  const delegate = useDelegate();
  const list = useQuery(delegationsQuery());
  const departments = useQuery(departmentsQuery());
  const [v, setV] = useState({ department: '', reason: '' });
  const [manager, setManager] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const [starts, setStarts] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const ready = !!v.department && !!manager && !!acting && !!starts && !!ends && !!v.reason.trim();
  return (
    <Section title={t('delegations')}>
      <p className="text-sm text-muted">{t('delegationsHelp')}</p>
      <QueryView query={list} empty={t('noDelegations')}>
        {(page) => (
          <ul className="grid gap-1">
            {page.items.map((d) => (
              <li
                key={d.id}
                className="grid gap-1 rounded-md border border-line bg-surface px-4 py-2 text-sm"
              >
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <Named id={d.delegate} /> {'→'} <Named id={d.manager} />
                  </span>
                  <span className="flex items-center gap-2">
                    <ToneBadge tone="waiting">{t('ordinaryOnly')}</ToneBadge>
                    <Status on={activeAt(d, now)} />
                  </span>
                </span>
                <span className="text-muted">{d.reason}</span>
              </li>
            ))}
          </ul>
        )}
      </QueryView>
      <div className="grid gap-3 border-t border-line pt-4 md:grid-cols-2">
        <Field label={t('department')} required>
          <Select
            value={v.department}
            onChange={(d) => setV({ ...v, department: d })}
            options={(departments.data?.items ?? []).map((d) => ({
              value: d.id,
              label: locale === 'ar' ? d.name_ar : d.name_en,
            }))}
          />
        </Field>
        <Field label={t('reason')} required>
          <TextInput value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} />
        </Field>
        <Field label={t('manager')} required>
          <StaffPicker value={manager} onChange={setManager} />
        </Field>
        <Field label={t('delegate')} required>
          <StaffPicker value={acting} onChange={setActing} />
        </Field>
        <Field label={t('starts')} required>
          <DateTimeInput value={starts} onChange={setStarts} />
        </Field>
        <Field label={t('ends')} required>
          <DateTimeInput value={ends} onChange={setEnds} />
        </Field>
        <div>
          <Button
            variant="primary"
            disabled={!ready}
            busy={delegate.isPending}
            onClick={() =>
              delegate.mutate(
                {
                  department: v.department,
                  manager: manager!,
                  delegate: acting!,
                  starts: starts!,
                  ends: ends!,
                  reason: v.reason.trim(),
                },
                { onSuccess: () => toast(t('delegated')) },
              )
            }
          >
            {t('delegate_')}
          </Button>
        </div>
      </div>
    </Section>
  );
}

function Disable() {
  const t = useTranslations('peopleAccess');
  const toast = useToast();
  const staff = useQuery(staffQuery());
  const [person, setPerson] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  // The disable operation takes the identity (principal) id; a staff record carries it as `actor`.
  const identity = staff.data?.items.find((s) => s.id === person)?.actor ?? person ?? '';
  const disable = useDisableIdentity(identity);
  return (
    <Section title={t('disable')}>
      <p className="text-sm text-muted">{t('disableHelp')}</p>
      <div className="grid max-w-md gap-3">
        <Field label={t('person')}>
          <StaffPicker value={person} onChange={setPerson} />
        </Field>
        <div>
          <Button variant="danger" disabled={!person} onClick={() => setOpen(true)}>
            {t('disable')}
          </Button>
        </div>
      </div>
      {open && (
        <Decision
          open
          onOpenChange={setOpen}
          title={t('disableTitle')}
          facts={[
            {
              label: t('person'),
              value: staff.data?.items.find((s) => s.id === person)?.full_name ?? <Named id={person ?? ''} />,
            },
          ]}
          confirm={t('disable')}
          danger
          reason={{ label: t('reason'), required: true }}
          command={disable}
          input={(reason) => ({ reason })}
          onDone={() => toast(t('disabled'))}
        >
          <p role="note" className="rounded-md bg-danger-bg p-3 text-sm text-danger-fg">
            {t('disableHelp')}
          </p>
        </Decision>
      )}
    </Section>
  );
}

export function PeopleAccess() {
  const t = useTranslations('peopleAccess');
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      <Invite />
      <Roles />
      <Delegations />
      <Disable />
    </div>
  );
}
