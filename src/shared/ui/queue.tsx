'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { Page } from '@/shared/api/types';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';
import { Select } from './controls';
import { QueryView } from './query-view';

export interface FilterDef {
  /** The query-string name, exactly as the contract names it. */
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Low columns drop first below 1024px. The first column is always kept: it carries the link. */
  priority?: 'high' | 'low';
}

/**
 * The filters, the cursor and the trail of earlier cursors, all in the URL so a refresh keeps them.
 * A filter change drops the cursor and the trail: it returns to the first page.
 */
export function useQueueState(defs: FilterDef[]) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const go = useCallback(
    (next: URLSearchParams) => {
      const q = next.toString();
      router.replace((q ? `${path}?${q}` : path) as Route, { scroll: false });
    },
    [router, path],
  );
  const filters = Object.fromEntries(
    defs.map((d) => [d.key, params.get(d.key) ?? '']).filter(([, v]) => v),
  ) as Record<string, string>;
  const cursor = params.get('cursor') ?? undefined;
  const trail = params.getAll('prev');
  return {
    filters,
    cursor,
    /** Identifies this view of the list. A new key means a new first look. */
    key: params.toString(),
    setFilter(key: string, value: string) {
      const next = new URLSearchParams(params);
      next.delete('cursor');
      next.delete('prev');
      if (value) next.set(key, value);
      else next.delete(key);
      go(next);
    },
    next(to: string) {
      const next = new URLSearchParams(params);
      next.delete('prev');
      trail.forEach((p) => next.append('prev', p));
      next.append('prev', cursor ?? '');
      next.set('cursor', to);
      go(next);
    },
    back() {
      const next = new URLSearchParams(params);
      const earlier = trail.at(-1);
      next.delete('prev');
      trail.slice(0, -1).forEach((p) => next.append('prev', p));
      if (earlier) next.set('cursor', earlier);
      else next.delete('cursor');
      go(next);
    },
    canGoBack: trail.length > 0,
    defs,
  };
}
export type QueueState = ReturnType<typeof useQueueState>;

/**
 * The list every department lives in. A real table, and on a phone one card per row; filters and paging in the URL; new rows wait behind a bar
 * so nothing moves under the pointer or focus. Arrows move between rows, Enter opens, `/` goes to the filters.
 * Polling is the query's `refetchInterval: poll.queue`; React Query pauses it while the tab is hidden.
 */
export function Queue<T extends { id: string }>({
  query,
  state,
  columns,
  rowHref,
  label,
  empty,
}: {
  query: UseQueryResult<Page<T>>;
  state: QueueState;
  columns: Column<T>[];
  rowHref: (row: T) => string;
  /** Names the table for screen readers. */
  label: string;
  empty: ReactNode;
}) {
  const t = useTranslations('queue');
  const root = useRef<HTMLDivElement>(null);
  const filterBox = useRef<HTMLDivElement>(null);

  // What the person is looking at stays put; whatever arrives later waits behind the bar.
  const [seen, setSeen] = useState<{ key: string; rows: T[] } | null>(null);
  const [unread, setUnread] = useState<Set<string>>(new Set());
  const incoming = query.data?.items;
  if (incoming && seen?.key !== state.key) {
    setSeen({ key: state.key, rows: incoming });
    setUnread(new Set());
  }
  const rows = incoming && seen ? seen.rows.map((r) => incoming.find((n) => n.id === r.id) ?? r) : [];
  const waiting = incoming && seen ? incoming.filter((n) => !seen.rows.some((r) => r.id === n.id)) : [];
  const load = () => {
    if (!incoming || !seen) return;
    setUnread(new Set(waiting.map((r) => r.id)));
    setSeen({ key: seen.key, rows: incoming });
  };
  const markRead = (id: string) =>
    setUnread((u) => {
      if (!u.has(id)) return u;
      const next = new Set(u);
      next.delete(id);
      return next;
    });

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
      const first = filterBox.current?.querySelector<HTMLElement>('select, input');
      if (!first) return;
      e.preventDefault();
      first.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const moveRow = (e: KeyboardEvent<HTMLTableSectionElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    const links = [...(root.current?.querySelectorAll<HTMLElement>('a[data-row-link]') ?? [])];
    const at = links.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: links.length - 1 }[e.key]!;
    links[Math.min(Math.max(to, 0), links.length - 1)]?.focus();
  };

  return (
    <div ref={root} className="grid gap-4">
      {state.defs.length > 0 && (
        <div
          ref={filterBox}
          role="group"
          aria-label={t('filters')}
          className="flex flex-wrap items-end gap-3"
        >
          {state.defs.map((d) => (
            <label key={d.key} className="grid min-w-44 gap-1 text-sm font-semibold">
              {d.label}
              <Select
                value={state.filters[d.key] ?? ''}
                onChange={(v) => state.setFilter(d.key, v)}
                options={d.options}
                placeholder={t('all')}
              />
            </label>
          ))}
        </div>
      )}

      {waiting.length > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-accent-soft px-4 py-2 text-sm"
        >
          <span>{t('newRows', { count: waiting.length })}</span>
          <Button size="sm" onClick={load}>
            {t('show')}
          </Button>
        </div>
      )}

      <QueryView query={query} empty={empty}>
        {() => (
          <div className="overflow-x-auto rounded-card border border-line bg-surface">
            <table className="stack w-full border-collapse text-start" aria-label={label}>
              <thead>
                <tr className="border-b border-line text-sm text-muted">
                  {columns.map((c, i) => (
                    <th
                      key={c.id}
                      scope="col"
                      className={cn(
                        'bg-sunken px-4 py-3 text-start font-semibold',
                        i > 0 && c.priority === 'low' && 'hidden lg:table-cell',
                      )}
                    >
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody onKeyDown={moveRow}>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="openable border-b border-line last:border-b-0 max-md:py-2"
                    onMouseEnter={() => markRead(row.id)}
                    onFocus={() => markRead(row.id)}
                  >
                    {columns.map((c, i) => (
                      <td
                        key={c.id}
                        data-label={c.header}
                        className={cn(
                          'px-4 py-3 align-middle max-md:py-1.5',
                          i > 0 && c.priority === 'low' && 'hidden lg:table-cell',
                        )}
                      >
                        {i === 0 ? (
                          <span className="flex items-center gap-2">
                            {unread.has(row.id) && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-link">
                                <span aria-hidden className="size-2 rounded-full bg-brand" />
                                {t('new')}
                              </span>
                            )}
                            <Link
                              href={rowHref(row) as Route}
                              data-row-link
                              className="font-semibold after:absolute after:inset-0 after:content-['']"
                            >
                              {c.cell(row)}
                            </Link>
                          </span>
                        ) : (
                          c.cell(row)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryView>

      {(state.canGoBack || query.data?.next_cursor) && (
        <nav aria-label={t('pager')} className="flex justify-end gap-3">
          <Button disabled={!state.canGoBack} onClick={state.back}>
            {t('back')}
          </Button>
          <Button
            disabled={!query.data?.next_cursor}
            onClick={() => query.data?.next_cursor && state.next(query.data.next_cursor)}
          >
            {t('next')}
          </Button>
        </nav>
      )}
    </div>
  );
}
