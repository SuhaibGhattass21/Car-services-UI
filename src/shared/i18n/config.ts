export const locales = ['ar', 'en'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'ar';
export const localeCookie = 'locale';
export const themeCookie = 'theme';

export const isLocale = (v: unknown): v is Locale => locales.includes(v as Locale);
export const dirOf = (locale: Locale) => (locale === 'ar' ? 'rtl' : 'ltr');
