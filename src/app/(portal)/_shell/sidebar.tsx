'use client';

import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
import { Logo } from '@/shared/brand/logo';
import { cn } from '@/shared/lib/cn';
import { setCookie } from '@/shared/lib/cookie';
import { useSession } from '@/shared/session';
import { itemFor, navFor } from '../../nav';

export const menuCookie = 'nav-collapsed';

/** The navy menu: only this person's departments. The active fill slides to the item you open. */
export function Sidebar({ collapsed: initial }: { collapsed: boolean }) {
  const t = useTranslations('nav');
  const path = usePathname();
  const session = useSession();
  const [collapsed, setCollapsed] = useState(initial);
  const active = itemFor(path)?.id;
  const list = useRef<HTMLDivElement>(null);
  const [fill, setFill] = useState<{ top: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    setFill(el ? { top: el.offsetTop, height: el.offsetHeight } : null);
  }, [active, collapsed]);

  return (
    <aside
      className={cn(
        'sticky top-0 flex h-dvh shrink-0 flex-col bg-nav text-nav-ink transition-[width] duration-(--move) ease-brand print:hidden',
        collapsed ? 'w-[72px]' : 'w-[248px] max-md:w-[72px]',
      )}
    >
      <div className={cn('flex h-16 items-center px-4', collapsed && 'justify-center px-0')}>
        <Logo onNav kind={collapsed ? 'mark' : 'logo'} className={collapsed ? 'w-9' : 'w-36'} />
      </div>
      <nav aria-label={t('menu')} className="flex-1 overflow-y-auto px-3 pb-4">
        <div ref={list} className="relative grid gap-5">
          {fill && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 rounded-md bg-nav-active transition-[transform,height] duration-(--move) ease-brand"
              style={{ transform: `translateY(${fill.top}px)`, height: fill.height }}
            />
          )}
          {navFor(session).map(({ group, items }) => (
            <div key={group} className="grid gap-1">
              {!collapsed && (
                <p className="px-3 pb-1 text-xs font-semibold text-nav-muted max-md:hidden">
                  {t(`groups.${group}`)}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const label = t(`items.${item.id}`);
                const current = item.id === active;
                return (
                  <Link
                    key={item.id}
                    href={item.href as Route}
                    title={collapsed ? label : undefined}
                    aria-label={collapsed ? label : undefined}
                    aria-current={current ? 'page' : undefined}
                    className={cn(
                      'relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors duration-(--quick)',
                      collapsed && 'justify-center px-0',
                      'max-md:justify-center max-md:px-0',
                      current ? 'text-nav-ink' : 'text-nav-muted hover:text-nav-ink',
                    )}
                  >
                    <Icon aria-hidden className={cn('size-5 shrink-0', current && 'text-brand-on-nav')} />
                    {!collapsed && <span className="truncate max-md:sr-only">{label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </nav>
      <button
        type="button"
        aria-label={collapsed ? t('expand') : t('collapse')}
        onClick={() => {
          setCookie(menuCookie, collapsed ? '0' : '1');
          setCollapsed(!collapsed);
        }}
        className="m-3 grid h-10 place-items-center rounded-md text-nav-muted hover:text-nav-ink"
      >
        {collapsed ? (
          <ChevronsRight aria-hidden className="size-5 rtl:rotate-180" />
        ) : (
          <ChevronsLeft aria-hidden className="size-5 rtl:rotate-180" />
        )}
      </button>
    </aside>
  );
}
