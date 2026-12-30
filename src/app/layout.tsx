import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@/styles/globals.css';
import { dirOf, themeCookie } from '@/shared/i18n/config';
import { Providers } from './providers';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common');
  return { title: { default: t('appName'), template: `%s · ${t('appName')}` } };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  // Light unless the person chose otherwise: the design system keeps most screens light.
  const theme = (await cookies()).get(themeCookie)?.value ?? 'light';
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      data-theme={theme === 'system' ? undefined : theme === 'dark' ? 'dark' : 'light'}
    >
      {/* Browser extensions add classes to <body> before React loads; that is not a mismatch of ours. */}
      <body suppressHydrationWarning>
        <NextIntlClientProvider>
          <Providers dir={dirOf(locale)}>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
