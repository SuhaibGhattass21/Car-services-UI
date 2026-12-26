import type { Locale } from '@/shared/i18n/config';

// Latin digits in both languages: amounts, plates and references must read the same to everyone.
const tag = { ar: 'ar-EG-u-nu-latn', en: 'en-EG' } as const;

/** The API only speaks integer minor units (piastres). Never do price arithmetic in the portal. */
export function formatMoney(minor: number, locale: Locale) {
  return new Intl.NumberFormat(tag[locale], { style: 'currency', currency: 'EGP' }).format(minor / 100);
}

/** "1,250.5" -> 125050. Returns null unless it is a plain amount with at most two decimals. */
export function parseMoney(text: string): number | null {
  const m = text.replaceAll(/[\s,]/g, '').match(/^(\d+)(?:\.(\d{1,2}))?$/);
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : null;
}

/** A whole number with grouping and Latin digits in both languages (odometer, counts). Not money. */
export const formatInt = (n: number, locale: Locale) => new Intl.NumberFormat(tag[locale]).format(n);

/** For cards and chart axes: "EGP 684.5K". The exact amount is always one press away, in the table. */
export const formatMoneyShort = (minor: number, locale: Locale) =>
  new Intl.NumberFormat(tag[locale], {
    style: 'currency',
    currency: 'EGP',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(minor / 100);
