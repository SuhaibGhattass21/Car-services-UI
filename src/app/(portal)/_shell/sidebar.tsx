'use client';

import { ChevronDown, ChevronsLeft, ChevronsRight, Lock, Menu as MenuIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Dialog as Radix } from 'radix-ui';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
import { Logo } from '@/shared/brand/logo';
import { cn } from '@/shared/lib/cn';
import { setCookie } from '@/shared/lib/cookie';
import { useSession } from '@/shared/session';
import { Avatar } from '@/shared/ui/picture';
import { itemFor, navFor, type NavGroup } from '../../nav';
import { LanguageToggle, ThemeToggle } from './prefs';

export const menuCookie = 'nav-collapsed';
/** A longer menu than this starts folded, so that a person with every page still finds the next step. */
const LONG = 16;

/** The navy menu: only this person's pages, and the locked ones of the department. The active fill slides. */
export function Sidebar({ collapsed: initial }: { collapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(initial);
  return (
    <aside
      className={cn(
        'sticky top-0 z-40 flex h-dvh shrink-0 flex-col bg-nav text-nav-ink transition-[width] duration-(--move) ease-brand max-md:hidden print:hidden',
        collapsed ? 'w-[72px]' : 'w-[260px]',
      )}
    >
      <Menu
        collapsed={collapsed}
        onCollapse={() => {
          setCookie(menuCookie, collapsed ? '0' : '1');
          setCollapsed(!collapsed);
        }}
      />
    </aside>
  );
}

/** The same menu on a phone: a button in the top bar slides it over the page, and choosing a page closes it. */
export function PhoneMenu() {
  const t = useTranslations('nav');
  const path = usePathname();
  // Open for one page only, so arriving at another one closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  return (
    <Radix.Root open={openAt === path} onOpenChange={(open) => setOpenAt(open ? path : null)}>
      <Radix.Trigger
        aria-label={t('menu')}
        className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-sunken md:hidden"
      >
        <MenuIcon aria-hidden className="size-6" />
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Overlay className="fade fixed inset-0 z-40 bg-nav/60 md:hidden" />
        <Radix.Content
          aria-describedby={undefined}
          className="slide-from-start fixed inset-y-0 start-0 z-50 flex w-[min(86%,20rem)] flex-col bg-nav text-nav-ink shadow-float md:hidden"
        >
          <Radix.Title className="sr-only">{t('menu')}</Radix.Title>
          <Menu collapsed={false} onPick={() => setOpenAt(null)} />
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

function Menu({
  collapsed,
  onCollapse,
  onPick,
}: {
  collapsed: boolean;
  onCollapse?: () => void;
  onPick?: () => void;
}) {
  const t = useTranslations('nav');
  const s = useTranslations('shell');
  const path = usePathname();
  const session = useSession();
  const groups = navFor(session);
  const long = groups.reduce((n, g) => n + g.items.length, 0) > LONG;
  const active = itemFor(path);
  const [folds, setFolds] = useState<Partial<Record<NavGroup, boolean>>>({});
  const isOpen = (g: NavGroup) => collapsed || (folds[g] ?? (!long || g === 'work' || g === active?.group));
  const list = useRef<HTMLDivElement>(null);
  const [fill, setFill] = useState<{ top: number; height: number } | null>(null);
  const shape = `${active?.id} ${collapsed} ${groups.map((g) => isOpen(g.group)).join()}`;

  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    setFill(el ? { top: el.offsetTop, height: el.offsetHeight } : null);
  }, [shape]);

  const who = session.profile;
  return (
    <>
      <Link
        href="/"
        aria-label={t('items.home')}
        onClick={onPick}
        className={cn('flex h-16 shrink-0 items-center px-5', collapsed && 'justify-center px-0')}
      >
        <Logo onNav kind={collapsed ? 'mark' : 'logo'} className={collapsed ? 'w-9' : 'w-36'} />
      </Link>
      <nav aria-label={t('menu')} className="nav-scroll flex-1 overflow-y-auto px-3 pb-4">
        <div ref={list} className="relative grid gap-3">
          {fill && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 rounded-md bg-nav-active transition-[transform,height] duration-(--move) ease-brand"
              style={{ transform: `translateY(${fill.top}px)`, height: fill.height }}
            />
          )}
          {groups.map(({ group, items }) => {
            const open = isOpen(group);
            const name = t(`groups.${group}`);
            return (
              <div key={group} className="grid gap-0.5">
                {!collapsed && (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-label={s('group', { group: name })}
                    onClick={() => setFolds((f) => ({ ...f, [group]: !open }))}
                    className="flex h-8 items-center justify-between rounded-md px-3 text-xs font-semibold text-nav-muted hover:text-nav-ink"
                  >
                    {name}
                    <ChevronDown
                      aria-hidden
                      className={cn(
                        'size-4 transition-transform duration-(--move)',
                        !open && '-rotate-90 rtl:rotate-90',
                      )}
                    />
                  </button>
                )}
                <div className={cn('grid gap-0.5', !open && 'hidden')}>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const label = t(`items.${item.id}`);
                    const current = item.id === active?.id;
                    const locked = item.state === 'locked';
                    const spoken = locked ? `${label} · ${s('locked')}` : label;
                    return (
                      <Link
                        key={item.id}
                        href={item.href as Route}
                        onClick={onPick}
                        title={collapsed ? spoken : undefined}
                        aria-label={collapsed || locked ? spoken : undefined}
                        aria-current={current ? 'page' : undefined}
                        className={cn(
                          'group relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors duration-(--quick)',
                          collapsed && 'justify-center px-0',
                          current ? 'text-nav-ink' : 'text-nav-muted hover:bg-nav-ink/5 hover:text-nav-ink',
                        )}
                      >
                        <Icon
                          aria-hidden
                          className={cn(
                            'size-5 shrink-0 transition-transform duration-(--move) ease-brand group-hover:scale-110',
                            current && 'text-brand-on-nav',
                          )}
                        />
                        {!collapsed && <span className="truncate">{label}</span>}
                        {locked && (
                          <Lock
                            aria-hidden
                            className={cn(
                              'size-3.5 shrink-0',
                              collapsed ? 'absolute end-1.5 top-1.5' : 'ms-auto',
                            )}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </nav>
      <div className={cn('flex items-center gap-1 border-t border-nav-ink/10 p-3', collapsed && 'flex-col')}>
        {who && (
          <Link
            href="/account"
            onClick={onPick}
            aria-label={`${s('signedInAs')}: ${who.name}`}
            className={cn(
              'flex min-w-0 flex-1 items-center gap-3 rounded-md p-1.5 hover:bg-nav-ink/5',
              collapsed && 'justify-center',
            )}
          >
            <Avatar name={who.name} photo={who.photo} size={36} />
            {!collapsed && (
              <span className="grid min-w-0">
                <span className="truncate text-sm font-semibold">{who.name}</span>
                <span className="truncate text-xs text-nav-muted">{who.title}</span>
              </span>
            )}
          </Link>
        )}
        {onCollapse ? (
          <button
            type="button"
            aria-label={collapsed ? t('expand') : t('collapse')}
            onClick={onCollapse}
            className={cn(
              'grid size-10 shrink-0 place-items-center rounded-md text-nav-muted hover:bg-nav-ink/5 hover:text-nav-ink',
              !who && !collapsed && 'mx-auto',
            )}
          >
            {collapsed ? (
              <ChevronsRight aria-hidden className="size-5 rtl:rotate-180" />
            ) : (
              <ChevronsLeft aria-hidden className="size-5 rtl:rotate-180" />
            )}
          </button>
        ) : (
          <span className="flex shrink-0 items-center">
            <LanguageToggle onNight />
            <ThemeToggle onNight />
          </span>
        )}
      </div>
    </>
  );
}
