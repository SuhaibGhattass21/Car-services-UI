import type { Tracking } from './api';

/** Exactly one tracked subject per session (the server checks it too). */
export const oneSubject = (s: { job?: string; vehicle?: string; unit?: string }) =>
  [s.job, s.vehicle, s.unit].filter(Boolean).length === 1;

/** Which kind of thing each subject id is, from the tracking sessions: a fleet unit or a customer's car. */
export function kindsOf(sessions: Pick<Tracking, 'unit' | 'vehicle'>[]) {
  const kinds = new Map<string, 'unit' | 'vehicle'>();
  for (const s of sessions) {
    if (s.unit) kinds.set(s.unit, 'unit');
    if (s.vehicle) kinds.set(s.vehicle, 'vehicle');
  }
  return kinds;
}

/** The window to trace, in instants. An empty or backwards window is refused. */
export const validWindow = (from: string | null, until: string | null) => !!from && !!until && from < until;
