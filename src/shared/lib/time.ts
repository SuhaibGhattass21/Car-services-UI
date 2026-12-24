import type { Locale } from '@/shared/i18n/config';

const tag = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' } as const;
const cairo = { timeZone: 'Africa/Cairo' } as const;

export const formatDateTime = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag[locale], { ...cairo, dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );

export const formatDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag[locale], { ...cairo, dateStyle: 'medium' }).format(new Date(iso));

/** Compact age for queues: "4 min ago". `now` is passed in so tests and polling stay deterministic. */
export function formatAge(iso: string, now: number, locale: Locale) {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  const rtf = new Intl.RelativeTimeFormat(tag[locale], { numeric: 'auto', style: 'short' });
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  if (Math.abs(minutes) < 60 * 24) return rtf.format(Math.round(minutes / 60), 'hour');
  return rtf.format(Math.round(minutes / 1440), 'day');
}
