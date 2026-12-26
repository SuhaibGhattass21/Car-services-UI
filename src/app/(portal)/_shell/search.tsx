'use client';

import { Lock, Search as SearchIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { Dialog } from 'radix-ui';
import { type KeyboardEvent, useEffect, useId, useMemo, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { useSession } from '@/shared/session';
import { navFor } from '../../nav';

/** Letters that people mix up in Arabic, and case in English, do not stop a match. */
const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064b-\u0652]/g, '');

/** Go to any page by a word of its name or of what it is for. Ctrl K opens it from anywhere. */
export function PageSearch() {
  const t = useTranslations('shell');
  const nav = useTranslations('nav');
  const guide = useTranslations('guide');
  const router = useRouter();
  const session = useSession();
  const list = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const all = useMemo(
    () =>
      navFor(session).flatMap(({ group, items }) =>
        items.map((i) => {
          const intro = `intro.${i.id}` as never;
          return {
            id: i.id,
            href: i.href,
            icon: i.icon,
            locked: i.state === 'locked',
            label: nav(`items.${i.id}`),
            group: nav(`groups.${group}`),
            hint: guide.has(intro) ? guide(intro) : '',
          };
        }),
      ),
    [session, nav, guide],
  );
  const words = plain(text.trim()).split(/\s+/);
  const found = all.filter((p) => words.every((w) => plain(`${p.label} ${p.group} ${p.hint}`).includes(w)));
  found.sort(
    (a, b) => Number(plain(b.label).includes(words[0]!)) - Number(plain(a.label).includes(words[0]!)),
  );

  const go = (href: string) => {
    setOpen(false);
    router.push(href as Route);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(Math.max(at + (e.key === 'ArrowDown' ? 1 : -1), 0), found.length - 1);
      setAt(next);
      document.getElementById(`${list}-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && found[at]) {
      e.preventDefault();
      go(found[at].href);
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        setText('');
        setAt(0);
      }}
    >
      <Dialog.Trigger className="flex h-11 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm text-muted transition-colors duration-(--quick) hover:border-line-strong max-lg:size-11 max-lg:justify-center max-lg:border-0 max-lg:bg-transparent max-lg:px-0 max-lg:text-ink max-lg:hover:bg-sunken lg:min-w-60">
        <SearchIcon aria-hidden className="size-5" />
        <span className="max-lg:sr-only">{t('search')}</span>
        <kbd
          dir="ltr"
          className="ms-auto rounded-sm border border-line bg-sunken px-1.5 text-xs font-medium max-lg:hidden"
        >
          {t('searchKeys')}
        </kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fade fixed inset-0 z-50 bg-nav/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="rise fixed inset-x-4 top-[12dvh] z-50 mx-auto grid max-h-[70dvh] max-w-xl grid-rows-[auto_1fr] overflow-hidden rounded-lg border border-line bg-raised shadow-float"
        >
          <Dialog.Title className="sr-only">{t('searchTitle')}</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <SearchIcon aria-hidden className="size-5 text-muted" />
            <input
              role="combobox"
              aria-expanded
              aria-controls={list}
              aria-activedescendant={found[at] ? `${list}-${at}` : undefined}
              aria-label={t('searchTitle')}
              placeholder={t('searchHint')}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setAt(0);
              }}
              onKeyDown={keys}
              className="h-14 w-full bg-transparent text-base outline-none placeholder:text-subtle"
            />
          </div>
          <ul id={list} role="listbox" aria-label={t('openPages')} className="overflow-y-auto p-2">
            {found.map((p, i) => {
              const Icon = p.icon;
              return (
                <li
                  key={p.id}
                  id={`${list}-${i}`}
                  role="option"
                  aria-selected={i === at}
                  onMouseMove={() => setAt(i)}
                  onClick={() => go(p.href)}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2',
                    i === at && 'bg-accent-soft',
                  )}
                >
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-md bg-sunken text-brand"
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="grid min-w-0">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {p.label}
                      {p.locked && (
                        <>
                          <Lock aria-hidden className="size-3.5 text-muted" />
                          <span className="sr-only">{t('locked')}</span>
                        </>
                      )}
                    </span>
                    <span className="truncate text-sm text-muted">{p.hint || p.group}</span>
                  </span>
                </li>
              );
            })}
            {!found.length && <li className="p-4 text-center text-muted">{t('searchEmpty')}</li>}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
