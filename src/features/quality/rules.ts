import type { Check } from './api';

export type Result = Check['result'];
export const keyResult: Record<string, Result> = { p: 'pass', f: 'fail', n: 'na' };

export interface Row {
  criterion: string;
  critical: boolean;
  result?: Result;
  note: string;
  corrective: string;
}

/** A fail needs a note saying what is wrong. Pass and not-applicable need none. */
export const rowComplete = (r: Row) => !!r.result && (r.result !== 'fail' || !!r.note.trim());
export const allAnswered = (rows: Row[]) => rows.length > 0 && rows.every((r) => !!r.result);
export const canSend = (rows: Row[]) => rows.length > 0 && rows.every(rowComplete);

/** The summary before sending: counts by result, and the failures with their notes, critical ones first. */
export function summary(rows: Row[]) {
  const count = (res: Result) => rows.filter((r) => r.result === res).length;
  const fails = rows
    .filter((r) => r.result === 'fail')
    .sort((a, b) => Number(b.critical) - Number(a.critical));
  return {
    pass: count('pass'),
    fail: count('fail'),
    na: count('na'),
    fails,
    criticalFailed: fails.some((f) => f.critical),
  };
}

export const toChecks = (rows: Row[]): Check[] =>
  rows.map((r) => ({
    criterion: r.criterion,
    result: r.result!,
    critical: r.critical,
    ...(r.note.trim() ? { note: r.note.trim() } : {}),
    ...(r.corrective.trim() ? { corrective: r.corrective.trim() } : {}),
  }));
