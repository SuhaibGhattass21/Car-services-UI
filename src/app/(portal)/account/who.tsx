'use client';

import { Lock } from 'lucide-react';
import type { Route } from 'next';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { type DepartmentCode, departments } from '@/domain/access';
import { useSession } from '@/shared/session';
import { Avatar } from '@/shared/ui/picture';
import { always, navFor } from '../../nav';

/** Who is signed in, and what this person may open. A page with a lock leads to where it can be asked for. */
export function Who() {
  const t = useTranslations('account');
  const nav = useTranslations('nav.items');
  const access = useTranslations('teamAccess.departments');
  const session = useSession();
  const who = session.profile;
  const pages = navFor(session)
    .flatMap((g) => g.items)
    .filter((i) => !always.includes(i.id));
  const groups = [
    { state: 'open', title: t('pages'), help: t('pagesHelp') },
    { state: 'locked', title: t('locked'), help: t('lockedHelp') },
  ] as const;
  const department = departments.find((d): d is DepartmentCode => d === who?.department);
  return (
    <>
      {who && (
        <section
          aria-label={t('you')}
          className="flex flex-wrap items-center gap-5 rounded-card border border-line bg-surface p-6 shadow-card"
        >
          <Avatar name={who.name} photo={who.photo} size={88} />
          <div className="grid gap-1">
            <h2 className="text-2xl font-semibold">{who.name}</h2>
            <p className="text-muted">{who.title}</p>
            {department && (
              <p className="mt-1 w-fit rounded-full bg-accent-soft px-3 py-0.5 text-sm font-semibold">
                {access(department)}
              </p>
            )}
          </div>
        </section>
      )}
      {groups.map(({ state, title, help }) => {
        const items = pages.filter((p) => p.state === state);
        return (
          items.length > 0 && (
            <section key={state} className="grid gap-3">
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="text-muted">{help}</p>
              <ul className="flex flex-wrap gap-2">
                {items.map((i) => {
                  const Icon = state === 'open' ? i.icon : Lock;
                  return (
                    <li key={i.id}>
                      <Link
                        href={i.href as Route}
                        className="openable flex h-11 items-center gap-2 rounded-md border border-line bg-surface px-4 text-sm font-semibold"
                      >
                        <Icon aria-hidden className="size-4 text-brand" strokeWidth={1.8} />
                        {nav(i.id)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )
        );
      })}
    </>
  );
}
