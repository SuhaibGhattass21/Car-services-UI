'use client';

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { type DepartmentCode, departments, type Level } from '@/domain/access';
import { CarLine } from '@/shared/brand/loader';
import { cn } from '@/shared/lib/cn';
import { Art, type ArtName, Avatar } from '@/shared/ui/picture';
import type { Credentials } from './sign-in-form';

export interface ReadyAccount {
  id: string;
  name: string;
  title: string;
  photo?: string;
  level: Level;
  department?: DepartmentCode;
  credentials: Credentials;
}

export const departmentArt: Record<DepartmentCode, ArtName> = {
  customer_service: 'headset',
  operations: 'tow',
  technical: 'wrench',
  procurement: 'parcel',
  quality: 'shield',
  finance: 'coins',
  hr: 'calendar',
};

/** Demo only: one press fills the form and opens that person's portal. The app never loads it with a real backend. */
export function QuickAccounts({
  accounts,
  onUse,
  busy,
}: {
  accounts: ReadyAccount[];
  onUse: (c: Credentials) => void;
  busy?: string;
}) {
  const t = useTranslations('auth.quick');
  const names = useTranslations('teamAccess.departments');
  const button = (a: ReadyAccount, label: string, note: string, i: number, big = false) => (
    <button
      key={a.id}
      type="button"
      aria-label={t('as', { name: a.name, title: a.title })}
      disabled={!!busy}
      onClick={() => onUse(a.credentials)}
      style={{ '--i': i } as CSSProperties}
      className={cn(
        'lift flex min-w-0 items-center gap-2.5 rounded-md border border-line bg-surface px-2 py-1 text-start disabled:cursor-default',
        big && 'rise gap-3 px-3 py-2 shadow-card',
        busy && busy !== a.credentials.login && 'opacity-55',
        busy === a.credentials.login && 'border-brand bg-accent-soft',
      )}
    >
      <Avatar name={a.name} photo={a.photo} size={big ? 40 : 30} />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-sm font-semibold">{label}</span>
        <span className="truncate text-xs text-muted">{note}</span>
      </span>
      {busy === a.credentials.login && <CarLine className="w-7 text-brand" />}
    </button>
  );
  const top = accounts.filter((a) => a.level === 'owner' || a.level === 'viewer');
  return (
    <section aria-labelledby="ready" className="grid w-full max-w-xl content-center gap-3">
      <header className="grid gap-0.5">
        <h2 id="ready" className="text-lg font-semibold">
          {t('title')}
        </h2>
        <p className="text-sm text-muted">{t('intro')}</p>
      </header>
      <div className="grid grid-cols-2 gap-3">
        {top.map((a, i) => button(a, a.title, a.level === 'owner' ? t('full') : t('reports'), i, true))}
      </div>
      <ul className="grid gap-1.5">
        {departments.map((d, i) => {
          const team = accounts.filter((a) => a.department === d);
          return (
            <li
              key={d}
              className="rise grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 rounded-card border border-line bg-surface p-1.5 ps-3 shadow-card"
              style={{ '--i': i + 2 } as CSSProperties}
            >
              <Art name={departmentArt[d]} size={48} eager />
              <span className="grid gap-1">
                <span className="text-sm font-semibold">{names(d)}</span>
                <span className="grid grid-cols-2 gap-2">
                  {team.map((a) => button(a, a.level === 'head' ? t('head') : t('employee'), a.name, 0))}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted">{t('demo')}</p>
    </section>
  );
}
