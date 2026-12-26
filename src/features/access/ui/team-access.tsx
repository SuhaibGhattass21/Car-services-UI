'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Lock, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Switch } from 'radix-ui';
import { type CSSProperties, useEffect, useState } from 'react';
import { type DepartmentCode, departments } from '@/domain/access';
import type { AccessPerson, AccessRequest, PageGrant } from '@/shared/api/proposed';
import { useProblemText } from '@/shared/i18n/problem';
import { cn } from '@/shared/lib/cn';
import { useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Select, TextInput } from '@/shared/ui/controls';
import { Age } from '@/shared/ui/data';
import { PageTitle } from '@/shared/ui/page-title';
import { Art, Avatar } from '@/shared/ui/picture';
import { QueryView } from '@/shared/ui/query-view';
import { useToast } from '@/shared/ui/toast';
import { accessPeopleQuery, accessRequestsQuery, pageAccessKeys, useDecideAccess, useSetPage } from '../api';
import { departmentArt } from './quick-accounts';

/** The menu's own names, order and groups, given by the app. */
export interface PageGroup {
  id: string;
  name: string;
  pages: { id: string; name: string; intro?: string }[];
}

function Request({ request: r, page, i }: { request: AccessRequest; page: string; i: number }) {
  const t = useTranslations('teamAccess');
  const words = useProblemText();
  const toast = useToast();
  const decide = useDecideAccess(r.id);
  const send = (decision: 'approve' | 'reject') =>
    decide.mutate(
      { decision },
      {
        onSuccess: () =>
          toast(decision === 'approve' ? t('approved', { page, name: r.name }) : t('rejected')),
      },
    );
  return (
    <li
      className="rise grid gap-3 rounded-card border border-line bg-surface p-4 shadow-card"
      style={{ '--i': i } as CSSProperties}
    >
      <div className="flex items-start gap-3">
        <Avatar name={r.name} photo={r.photo} size={44} />
        <div className="grid min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate font-semibold">{r.name}</span>
            <span className="shrink-0 text-xs text-muted">
              <Age at={r.at} />
            </span>
          </span>
          <span className="text-sm font-semibold text-link">{t('asksFor', { page })}</span>
          <span className="text-sm text-muted">{r.reason}</span>
        </div>
      </div>
      {decide.error && (
        <p role="alert" className="text-sm text-danger-fg">
          {words(decide.error)}
        </p>
      )}
      <div className="flex gap-2">
        <Button size="sm" busy={decide.isPending} onClick={() => send('approve')} className="flex-1">
          <Check aria-hidden className="size-4 text-success-fg" />
          {t('approve')}
        </Button>
        <Button size="sm" variant="quiet" onClick={() => send('reject')} className="flex-1">
          <X aria-hidden className="size-4" />
          {t('reject')}
        </Button>
      </div>
    </li>
  );
}

function PageRow({
  person,
  grant,
  page,
}: {
  person: AccessPerson;
  grant: PageGrant;
  page: PageGroup['pages'][number];
}) {
  const t = useTranslations('teamAccess');
  const words = useProblemText();
  const toast = useToast();
  const set = useSetPage(person.id);
  const fixed = grant.fixed || !person.editable;
  // While the answer is on its way the switch already shows what was asked for.
  const on = set.isPending ? set.variables.on : grant.on;
  const label = `access-${page.id}`;
  return (
    <li className="flex items-center gap-4 rounded-md px-3 py-2.5 hover:bg-sunken">
      <span className="grid min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span id={label} className="font-semibold">
            {page.name}
          </span>
          {grant.restricted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-waiting-bg px-2 text-xs font-semibold text-waiting-fg">
              <Lock aria-hidden className="size-3" />
              {t('restricted')}
            </span>
          )}
        </span>
        {page.intro && <span className="text-sm text-muted">{page.intro}</span>}
        {set.error && (
          <span role="alert" className="text-sm text-danger-fg">
            {words(set.error)}
          </span>
        )}
      </span>
      <Switch.Root
        aria-labelledby={label}
        checked={on}
        disabled={fixed || set.isPending}
        title={grant.fixed && person.editable ? t('fixed') : undefined}
        onCheckedChange={(next) =>
          set.mutate(
            { page: page.id, on: next },
            { onSuccess: () => toast(t(next ? 'turnedOn' : 'turnedOff', { page: page.name })) },
          )
        }
        className="relative h-7 w-12 shrink-0 rounded-full border border-line-strong bg-sunken transition-colors duration-(--move) disabled:cursor-not-allowed disabled:opacity-55 data-[state=checked]:border-action data-[state=checked]:bg-action"
      >
        <Switch.Thumb className="block size-5 translate-x-1 rounded-full bg-ink transition-transform duration-(--move) ease-brand data-[state=checked]:translate-x-6 data-[state=checked]:bg-on-action rtl:-translate-x-1 rtl:data-[state=checked]:-translate-x-6" />
      </Switch.Root>
    </li>
  );
}

function PersonPages({ person, groups }: { person: AccessPerson; groups: PageGroup[] }) {
  const t = useTranslations('teamAccess');
  const [all, setAll] = useState(false);
  const mine = (id: string) => person.pages.find((g) => g.page === id);
  // The Super Admin may also give a page of another department, so those are one press away.
  const owner = useSession().roles.includes('SA') && person.editable;
  const shown = groups
    .map((g) => ({
      ...g,
      rows: g.pages.flatMap((p) => {
        const grant = mine(p.id) ?? (owner && all ? { page: p.id, on: false } : undefined);
        return grant ? [{ p, grant }] : [];
      }),
    }))
    .filter((g) => g.rows.length);
  return (
    <section
      key={person.id}
      aria-label={t('pagesOf', { name: person.name })}
      className="fade grid content-start gap-5 rounded-card border border-line bg-surface p-5 shadow-card"
    >
      <header className="flex flex-wrap items-center gap-4 border-b border-line pb-5">
        <Avatar name={person.name} photo={person.photo} size={64} />
        <div className="grid flex-1">
          <h2 className="text-xl font-semibold">{person.name}</h2>
          <p className="text-muted">
            {person.title} · {t(`levels.${person.level}`)}
          </p>
          <p dir="ltr" className="w-fit text-sm text-subtle">
            {person.login}
          </p>
        </div>
        {person.department && (
          <Art name={departmentArt[person.department]} size={72} className="max-md:hidden" />
        )}
      </header>
      {person.level === 'owner' ? (
        <p className="text-muted">{t('ownerNote')}</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {t('always')} {!person.editable && t('readOnly')}
          </p>
          <div className="grid gap-5">
            {shown.map((g) => (
              <div key={g.id} className="grid gap-1">
                <h3 className="px-3 text-sm font-semibold text-muted">{g.name}</h3>
                <ul>
                  {g.rows.map(({ p, grant }) => (
                    <PageRow key={`${person.id} ${p.id}`} person={person} page={p} grant={grant} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {owner && (
            <Button className="justify-self-start" aria-pressed={all} onClick={() => setAll(!all)}>
              {all ? t('lessPages') : t('morePages')}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

/** Who may open what: the requests that wait, the people, and one switch for each page. The server decides who may switch. */
export function TeamAccess({ groups }: { groups: PageGroup[] }) {
  const t = useTranslations('teamAccess');
  const client = useQueryClient();
  const me = useSession();
  const people = useQuery(accessPeopleQuery());
  const requests = useQuery(accessRequestsQuery());
  const [text, setText] = useState('');
  const [department, setDepartment] = useState('');
  const [chosen, setChosen] = useState<string>();
  const nameOf = (id: string) => groups.flatMap((g) => g.pages).find((p) => p.id === id)?.name ?? id;

  // Another tab (another person of the demo) asked or answered: show it at once.
  useEffect(() => {
    const again = () => void client.invalidateQueries({ queryKey: pageAccessKeys.all });
    window.addEventListener('storage', again);
    return () => window.removeEventListener('storage', again);
  }, [client]);

  const waiting = requests.data?.items.filter((r) => r.state === 'pending' && r.person !== me.actor_id) ?? [];
  return (
    <div className="grid gap-6">
      <PageTitle>{t('title')}</PageTitle>
      {waiting.length > 0 && (
        <section className="grid gap-3" aria-label={t('requests')}>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            {t('requests')}
            <span className="rounded-full bg-waiting-bg px-2.5 text-sm font-semibold text-waiting-fg">
              {waiting.length}
            </span>
          </h2>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {waiting.map((r, i) => (
              <Request key={r.id} request={r} page={nameOf(r.page)} i={i} />
            ))}
          </ul>
        </section>
      )}
      <QueryView query={people} empty={t('empty')}>
        {({ items }) => {
          const own = new Set(items.map((p) => p.department).filter(Boolean));
          const found = items.filter(
            (p) =>
              (!department || (p.department ?? 'company') === department) &&
              `${p.name} ${p.title} ${p.login}`.toLowerCase().includes(text.trim().toLowerCase()),
          );
          const person = items.find((p) => p.id === chosen) ?? found.find((p) => p.editable) ?? found[0];
          const levels = [
            ['company', found.filter((p) => p.level === 'owner' || p.level === 'viewer')],
            ['heads', found.filter((p) => p.level === 'head')],
            ['employees', found.filter((p) => p.level === 'employee')],
          ] as const;
          return (
            <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
              <section className="grid content-start gap-4 lg:sticky lg:top-20" aria-label={t('people')}>
                <div className="grid gap-2">
                  <span className="relative block">
                    <Search
                      aria-hidden
                      className="pointer-events-none absolute start-3 top-3 size-5 text-muted"
                    />
                    <TextInput
                      aria-label={t('search')}
                      placeholder={t('search')}
                      className="ps-10"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                    />
                  </span>
                  {own.size > 1 && (
                    <Select
                      aria-label={t('all')}
                      placeholder={t('all')}
                      value={department}
                      onChange={setDepartment}
                      options={departments.map((d: DepartmentCode) => ({
                        value: d,
                        label: t(`departments.${d}`),
                      }))}
                    />
                  )}
                </div>
                <div className="grid gap-4 lg:max-h-[calc(100dvh-16rem)] lg:overflow-y-auto">
                  {levels.map(
                    ([id, list]) =>
                      list.length > 0 && (
                        <div key={id} className="grid gap-1">
                          <h2 className="px-2 text-sm font-semibold text-muted">{t(id)}</h2>
                          <ul className="grid gap-1">
                            {list.map((p) => (
                              <li key={p.id}>
                                <button
                                  type="button"
                                  aria-pressed={p.id === person?.id}
                                  onClick={() => setChosen(p.id)}
                                  className={cn(
                                    'flex w-full items-center gap-3 rounded-md border border-transparent p-2 text-start transition-colors duration-(--quick) hover:bg-accent-soft',
                                    p.id === person?.id && 'border-brand bg-accent-soft',
                                  )}
                                >
                                  <Avatar name={p.name} photo={p.photo} size={40} />
                                  <span className="grid min-w-0">
                                    <span className="truncate text-sm font-semibold">{p.name}</span>
                                    <span className="truncate text-xs text-muted">
                                      {p.level === 'owner'
                                        ? p.title
                                        : t('openCount', {
                                            on: p.pages.filter((g) => g.on).length,
                                            all: p.pages.length,
                                          })}
                                    </span>
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ),
                  )}
                  {!found.length && <p className="p-4 text-center text-muted">{t('empty')}</p>}
                </div>
              </section>
              {person && <PersonPages key={person.id} person={person} groups={groups} />}
            </div>
          );
        }}
      </QueryView>
      <section className="grid items-center gap-5 rounded-card border border-line bg-surface p-5 shadow-card md:grid-cols-[auto_1fr]">
        <Art name="key" size={96} className="max-md:hidden" />
        <div className="grid gap-2">
          <h2 className="font-semibold">{t('ruleTitle')}</h2>
          <ul className="grid list-disc gap-1 ps-5 text-sm text-muted">
            <li>{t('ruleOwner')}</li>
            <li>{t('ruleHead')}</li>
            <li>{t('ruleEmployee')}</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
