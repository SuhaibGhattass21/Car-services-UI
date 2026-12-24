'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

/**
 * While `dirty`, closing the tab, reloading, or following a link on this site asks first.
 * Next's router has no "leaving" event, so links are caught on click.
 */
export function useUnsavedGuard(dirty: boolean) {
  const t = useTranslations('nav');
  useEffect(() => {
    if (!dirty) return;
    const leaving = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
      if (
        !a ||
        a.target === '_blank' ||
        a.origin !== location.origin ||
        a.pathname + a.search === location.pathname + location.search
      )
        return;
      if (!window.confirm(t('unsaved'))) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', leaving);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', leaving);
      document.removeEventListener('click', click, true);
    };
  }, [dirty, t]);
}
