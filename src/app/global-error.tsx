'use client';

import { useEffect } from 'react';
import '@/styles/globals.css';
import { defaultLocale, dirOf, isLocale, localeCookie } from '@/shared/i18n/config';
import arPage from '@/messages/ar/page.json';
import enPage from '@/messages/en/page.json';
import { reportError } from '@/shared/api/report';

const saved = () => {
  const v = document.cookie.match(new RegExp(`(?:^|; )${localeCookie}=([^;]*)`))?.[1];
  return isLocale(v) ? v : defaultLocale;
};

/** The last resort: the layout itself broke, so there are no providers. Words come straight from the message files. */
export default function GlobalError({ error, reset }: { error: unknown; reset: () => void }) {
  useEffect(() => reportError(error), [error]);
  const locale = saved();
  const t = locale === 'ar' ? arPage : enPage;
  const digest = (error as { digest?: string } | null)?.digest;
  return (
    <html lang={locale} dir={dirOf(locale)} data-theme="light">
      <body>
        <main role="alert" className="mx-auto grid max-w-xl justify-items-center gap-3 p-6 pt-24 text-center">
          <p className="text-lg font-semibold">{t.failed}</p>
          {digest && (
            <p className="text-sm text-muted">
              {t.reference}: <bdi dir="ltr">{digest}</bdi>
            </p>
          )}
          <button
            type="button"
            onClick={() => reset()}
            className="h-11 rounded-md bg-action px-5 text-sm font-semibold text-on-action"
          >
            {t.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
