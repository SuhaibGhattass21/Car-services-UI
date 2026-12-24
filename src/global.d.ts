import type { messages } from '@/messages';
import type { Locale } from '@/shared/i18n/config';

declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: (typeof messages)['en'];
  }
}
