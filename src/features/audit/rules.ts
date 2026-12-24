import { type Change, diffValues } from '@/shared/lib/diff';

/** A value the server has hidden. The portal never tries to guess or restore it. */
export const isHidden = (v: unknown) =>
  typeof v === 'string' && /^(\[?redacted\]?|\*{3,}|•{3,})$/i.test(v.trim());

export interface Row {
  path: string;
  before: unknown;
  now: unknown;
  hidden: boolean;
}

/** Only the fields that changed, each marked when either side was hidden by the server. */
export const changesOf = (before: unknown, after: unknown): Row[] =>
  diffValues(before ?? {}, after ?? {}).map((c: Change) => ({
    ...c,
    hidden: isHidden(c.before) || isHidden(c.now),
  }));

/** Anything that is not a plain value is written as JSON so it can be read, never as [object Object]. */
export const show = (v: unknown) => (v === undefined ? '' : typeof v === 'string' ? v : JSON.stringify(v));
export const mayRead = (roles: string[]) => roles.includes('SA');
