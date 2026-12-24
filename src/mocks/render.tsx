import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { Direction } from 'radix-ui';
import type { ReactElement } from 'react';
import { messages } from '@/messages';
import { dirOf, type Locale } from '@/shared/i18n/config';

/** Component-test wrapper: real messages, fresh cache, chosen language. */
export function renderApp(ui: ReactElement, { locale = 'en' }: { locale?: Locale } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="Africa/Cairo">
      <QueryClientProvider client={client}>
        <Direction.Provider dir={dirOf(locale)}>{ui}</Direction.Provider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}
