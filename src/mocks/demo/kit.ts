import { HttpResponse } from 'msw';

/** Ids in the demo company say what they are, so two kinds never collide. */
const kinds = [
  'staff', 'customer', 'vehicle', 'provider', 'department', 'district', 'team', 'unit', 'lookup', 'service', 'template',
  'question', 'policy', 'request', 'item', 'triage', 'offer', 'component', 'job', 'hold', 'work', 'spec', 'custody', 'leg',
  'handover', 'signature', 'delivery', 'dispatch', 'delay', 'fleetEvent', 'member', 'diagnosis', 'part', 'supplierOffer',
  'purchase', 'purchaseLine', 'movement', 'resource', 'reservation', 'repair', 'consumption', 'qc', 'exception', 'quote',
  'quoteLine', 'invoice', 'invoiceLine', 'payment', 'allocation', 'adjustment', 'batch', 'expense', 'settlement', 'task',
  'approval', 'exceptionRecord', 'transition', 'appointment', 'interaction', 'ownership', 'case', 'claim', 'warranty',
  'survey', 'shift', 'attendance', 'leave', 'training', 'evaluation', 'role', 'grant', 'staffRole', 'delegation', 'audit',
  'tracking', 'file', 'attachment', 'eligibility', 'bundle', 'compatibility', 'notice', 'export', 'feedback', 'session',
  'correlation', 'report', 'made', 'submission', 'answer',
] as const; // prettier-ignore
export type Kind = (typeof kinds)[number];
export const id = (kind: Kind, n: number) =>
  `00000000-0000-4000-8000-${(kinds.indexOf(kind) + 16).toString(16)}${String(n).padStart(10, '0')}`;

/** A word in both languages. It travels as an object and becomes the reader's language when the answer is sent. */
export const say = (en: string, ar: string) => ({ en, ar }) as unknown as string;
export const locale = () =>
  typeof document !== 'undefined' && /(?:^|; )locale=en/.test(document.cookie) ? 'en' : 'ar';

const isWord = (v: object): v is { en: string; ar: string } =>
  'en' in v && 'ar' in v && Object.keys(v).length === 2;
export function localize<T>(value: T): T {
  if (Array.isArray(value)) return value.map(localize) as T;
  if (value && typeof value === 'object') {
    if (isWord(value)) return value[locale()] as T;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v)])) as T;
  }
  return value;
}
export const word = (v: string) => localize(v);

export const send = (body: object) => HttpResponse.json(localize(body));
export const page = (items: object[]) => send({ items, next_cursor: null });
export const refuse = (status: number, code: string, more: object = {}) =>
  HttpResponse.json({ code, message: code, ...more }, { status });
export const receipt = (of: string, version = 2, more: object = {}) =>
  HttpResponse.json({ id: of, version, correlation: crypto.randomUUID(), ...more });

const start = Date.now();
const MIN = 60_000;
/** Moments around now, so the demo always looks like today. */
export const ago = (minutes: number) => new Date(start - minutes * MIN).toISOString();
export const ahead = (minutes: number) => new Date(start + minutes * MIN).toISOString();
export const daysAgo = (d: number, hour = 10) => clock(-d, hour);
/** `hour` o'clock in Cairo, `days` from today. */
export function clock(days: number, hour: number) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(
    new Date(start + days * 1440 * MIN),
  );
  const noon = new Date(`${day}T12:00:00Z`);
  const there = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(
      noon,
    ),
  );
  return new Date(noon.getTime() + (hour - there) * 60 * MIN).toISOString();
}
export const dayOf = (iso: string) => iso.slice(0, 10);

export const base = (minutes: number, version = 1) => ({
  version,
  created_at: ago(minutes),
  updated_at: ago(Math.max(1, Math.round(minutes / 3))),
});
