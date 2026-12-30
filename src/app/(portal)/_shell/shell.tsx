'use client';

import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { type ReactNode, useMemo, ViewTransition } from 'react';
import { PageGranted, useSession } from '@/shared/session';
import { Denied } from '@/shared/ui/page-state';
import { type PageInfo, PageInfoContext } from '@/shared/ui/page-title';
import { itemFor, pathState } from '../../nav';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

// Two pieces that most pages never show: they arrive when they are needed, not with every page.
const LockedPage = dynamic(() => import('@/features/access/ui/locked-page').then((m) => m.LockedPage));
const TaskBar = dynamic(() => import('@/features/tasks/ui/task-bar').then((m) => m.TaskBar), { ssr: false });
/** A page of one record: the address holds its id. */
const isRecord = (path: string) => /[0-9a-f]{8}-[0-9a-f-]{27}/.test(path);

/** The frame: menu, top bar, and the page guard that reads the same list as the menu. */
export function Shell({ collapsed, children }: { collapsed: boolean; children: ReactNode }) {
  const t = useTranslations('nav');
  const guide = useTranslations('guide');
  const session = useSession();
  const path = usePathname();
  const item = itemFor(path);
  const state = pathState(path, session);
  const info = useMemo<PageInfo | null>(() => {
    if (!item) return null;
    const own = path === item.href;
    const has = guide.has(`intro.${item.id}` as never);
    return {
      icon: item.icon,
      intro: own && has ? guide(`intro.${item.id}` as never) : undefined,
      steps:
        own && has
          ? ['1', '2', '3']
              .map((n) => `steps.${item.id}.${n}` as never)
              .filter((k) => guide.has(k))
              .map((k) => guide(k))
          : undefined,
    };
  }, [item, path, guide]);
  return (
    <div className="flex min-h-dvh">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-surface focus:p-3 print:hidden"
      >
        {t('skip')}
      </a>
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        {/* One page leaves and the next arrives; the menu and the top bar stay still (docs/brand/identity.md, Motion). */}
        <ViewTransition key={path} default="none" enter="page-in" exit="page-out">
          <main
            id="content"
            className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 print:max-w-none print:p-0"
          >
            <PageInfoContext value={info}>
              <PageGranted value={path === item?.href && session.permissions.includes(`page:${item.id}`)}>
                {state === 'open' ? (
                  <>
                    {isRecord(path) && <TaskBar path={path} />}
                    {children}
                  </>
                ) : state === 'locked' && item ? (
                  <LockedPage page={item.id} name={t(`items.${item.id}`)} />
                ) : (
                  <Denied page />
                )}
              </PageGranted>
            </PageInfoContext>
          </main>
        </ViewTransition>
      </div>
    </div>
  );
}
