'use client';

import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { QuickContact } from '@/features/customers/ui/interactions';
import { useSession } from '@/shared/session';
import { Denied } from '@/shared/ui/page-state';
import { mayOpen } from '../../nav';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

/** The frame: menu, top bar, and the page guard that reads the same list as the menu. */
export function Shell({ collapsed, children }: { collapsed: boolean; children: ReactNode }) {
  const t = useTranslations('nav');
  const session = useSession();
  const path = usePathname();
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
        <div id="content" className="mx-auto w-full max-w-7xl flex-1 p-6 print:max-w-none print:p-0">
          {mayOpen(path, session) ? children : <Denied />}
        </div>
        <QuickContact />
      </div>
    </div>
  );
}
