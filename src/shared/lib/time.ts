import type { Locale } from '@/shared/i18n/config';

const tag = { ar: 'ar-EG-u-nu-latn', en: 'en-GB' } as const;
const cairo = { timeZone: 'Africa/Cairo' } as const;

export const formatDateTime = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag[locale], { ...cairo, dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );

export const formatDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag[locale], { ...cairo, dateStyle: 'medium' }).format(new Date(iso));

/** A day inside a chart or a small card: "12 Dec". */
export const formatDay = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag[locale], { ...cairo, day: 'numeric', month: 'short' }).format(new Date(iso));

export const formatTime = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag[locale], { ...cairo, timeStyle: 'short' }).format(new Date(iso));

/** Compact age for queues: "4 min ago". `now` is passed in so tests and polling stay deterministic. */
export function formatAge(iso: string, now: number, locale: Locale) {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  const rtf = new Intl.RelativeTimeFormat(tag[locale], { numeric: 'auto', style: 'short' });
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  if (Math.abs(minutes) < 60 * 24) return rtf.format(Math.round(minutes / 60), 'hour');
  return rtf.format(Math.round(minutes / 1440), 'day');
}

const cairoParts = new Intl.DateTimeFormat('en-CA', {
  ...cairo,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'longOffset',
});

function cairoOffset(ms: number) {
  const name = cairoParts.formatToParts(ms).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+02:00';
  const m = name.match(/([+-])(\d\d):(\d\d)/);
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 60_000 : 0;
}

/** "2026-04-24T01:30" typed as Cairo wall time -> UTC ISO. Null when it is not a complete date and time.
 *  A time that happens twice (clocks go back) takes the first; one that never happens (clocks go forward) moves on. */
export function cairoToUtc(local: string): string | null {
  const m = local.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/);
  if (!m) return null;
  const wall = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!);
  if (Number.isNaN(wall)) return null;
  const offsets = [...new Set([cairoOffset(wall - 43_200_000), cairoOffset(wall + 43_200_000)])];
  const valid = offsets.map((o) => wall - o).filter((utc) => wall - utc === cairoOffset(utc));
  return new Date(valid.length ? Math.min(...valid) : wall - Math.min(...offsets)).toISOString();
}

/** UTC ISO -> "2026-04-24T01:30" in Cairo wall time, what a datetime-local input shows. */
export function utcToCairo(iso: string): string {
  const p = Object.fromEntries(cairoParts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** The Cairo calendar day ("2026-12-22") and the hour with minutes as a fraction (14.5) of an instant. */
export function cairoDayHour(iso: string): { day: string; hour: number } {
  const p = Object.fromEntries(cairoParts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: (Number(p.hour) % 24) + Number(p.minute) / 60 };
}
