export const mayAdd = (roles: string[]) => roles.includes('HR');
export const maySuspend = (roles: string[], s: { active: boolean }) =>
  (roles.includes('HR') || roles.includes('SA')) && s.active;

export const employments = ['employee', 'contractor'] as const;

/** The list narrowed by employment type. Department is the server's own filter. */
export const byEmployment = <S extends { employment: string }>(items: S[], kind: string) =>
  kind ? items.filter((s) => s.employment === kind) : items;

/** The period someone is on the books: from the start date to the end date, or open ended. */
export const periodOf = (s: { start_date: string; end_date?: string | null }) => ({
  from: s.start_date,
  to: s.end_date ?? null,
});

/** Names a field that would carry pay. There is none in the contract; the form and page never offer one. */
export const forbiddenFields = ['salary', 'wage', 'pay', 'compensation'] as const;

const DAY = 86_400_000;
/** Saturday-first week of the Cairo day given ("2026-12-26" is a Saturday). Days are plain calendar dates. */
export function weekOf(day: string): string[] {
  const d = new Date(`${day}T00:00:00Z`);
  const back = (d.getUTCDay() + 1) % 7; // Saturday = 6 -> 0 days back, Sunday = 0 -> 1 day back
  const first = d.getTime() - back * DAY;
  return Array.from({ length: 7 }, (_, i) => new Date(first + i * DAY).toISOString().slice(0, 10));
}
export const shiftWeek = (day: string, weeks: number) =>
  new Date(new Date(`${day}T00:00:00Z`).getTime() + weeks * 7 * DAY).toISOString().slice(0, 10);

/** How long a shift lasts, from the two instants. A night across the clock change keeps its length. */
export const lengthHours = (s: { starts: string; ends: string }) =>
  (new Date(s.ends).getTime() - new Date(s.starts).getTime()) / 3_600_000;

/** The part of a shift that falls inside one Cairo day, as shares of that day's real length (23, 24 or 25 hours). */
export function segment(
  s: { starts: string; ends: string },
  day: { start: number; end: number },
): { start: number; span: number } | null {
  const a = Math.max(new Date(s.starts).getTime(), day.start);
  const b = Math.min(new Date(s.ends).getTime(), day.end);
  if (b <= a) return null;
  const total = day.end - day.start;
  return { start: ((a - day.start) / total) * 100, span: ((b - a) / total) * 100 };
}

/** Whether two time ranges overlap. Used to hint at approved leave; the server decides. */
export const overlaps = (a: { starts: string; ends: string }, b: { starts: string; ends: string }) =>
  new Date(a.starts).getTime() < new Date(b.ends).getTime() &&
  new Date(b.starts).getTime() < new Date(a.ends).getTime();

export const approvedLeaveOver = <L extends { staff: string; starts: string; ends: string; state: string }>(
  leave: L[],
  staff: string,
  range: { starts: string; ends: string },
) => leave.find((l) => l.state === 'approved' && l.staff === staff && overlaps(l, range));

/** A night shift is one that starts on one Cairo day and ends on the next. */
export const crossesMidnight = (s: { starts: string; ends: string }, day: (iso: string) => string) =>
  day(s.starts) !== day(s.ends);

/** Whole minutes between a planned time and the actual one: positive is later, negative is earlier. Not judged. */
export const minutesBetween = (planned: string, actual: string) =>
  Math.round((new Date(actual).getTime() - new Date(planned).getTime()) / 60_000);

/** A record that can be approved with others: it has both a check-in and a check-out, and is waiting for review. */
export const complete = (a: { state: string; check_in?: string | null; check_out?: string | null }) =>
  a.state === 'submitted' && !!a.check_in && !!a.check_out;

export const mayReview = (roles: string[]) => roles.includes('Manager');

/** The outcome of approving several: the people approved, and the people whose command was refused, by name. */
export function tally(results: { name: string; ok: boolean; why?: string }[]) {
  return { approved: results.filter((r) => r.ok).map((r) => r.name), failed: results.filter((r) => !r.ok) };
}

/** The planned work a leave request touches: this person's shifts that overlap it and have not been cancelled or finished. */
export const touchedShifts = <S extends { staff: string; starts: string; ends: string; state: string }>(
  shifts: S[],
  leave: { staff: string; starts: string; ends: string },
) =>
  shifts.filter(
    (s) => s.staff === leave.staff && ['planned', 'active'].includes(s.state) && overlaps(s, leave),
  );

export const mayDecide = (roles: string[]) => roles.includes('Manager');

/** Expiry first: those that expire soonest (or already have) come first; ones with no expiry last. Expired stay in the list. */
export function expiryFirst<T extends { expires?: string | null }>(items: T[]) {
  return [...items].sort((a, b) => (a.expires ?? '9999').localeCompare(b.expires ?? '9999'));
}
export const isExpired = (t: { state: string; expires?: string | null }, now: number) =>
  t.state === 'expired' || (!!t.expires && new Date(t.expires).getTime() < now);

export const groupBy = <T>(items: T[], key: (t: T) => string) => {
  const m = new Map<string, T[]>();
  for (const i of items) m.set(key(i), [...(m.get(key(i)) ?? []), i]);
  return [...m].map(([k, v]) => ({ key: k, items: v }));
};

/** A training can be verified only once completed and with proof attached; the server checks the proof itself. */
export const canVerify = (t: { state: string; proof?: string | null }) =>
  t.state === 'completed' && !!t.proof;
export const mayManageTraining = (roles: string[]) => roles.includes('HR');
export const mayEvaluate = (roles: string[]) => roles.includes('Manager');

/** An evaluation whose period has not ended yet shows a figure that can still grow: provisional (R-24). */
export const provisionalPeriod = (e: { ends: string }, today: string) => e.ends >= today;

/** How far the device's clock is from the server's, from one answer: add this to the device clock to get the server's. */
export const clockOffset = (c: { serverMs: number; deviceMs: number }) => c.serverMs - c.deviceMs;
export const serverNow = (offset: number, deviceNow: number) => deviceNow + offset;

/** The shift to act on today: the one that has not ended yet and starts soonest. */
export function currentShift<S extends { starts: string; ends: string; state: string }>(
  shifts: S[],
  now: number,
) {
  return [...shifts]
    .filter((s) => ['planned', 'active'].includes(s.state) && new Date(s.ends).getTime() > now)
    .sort((a, b) => a.starts.localeCompare(b.starts))[0];
}

/** The one button for today: check in when no attendance is open for the shift, check out when one is. */
export function checkAction(
  shift: { id: string; version?: number; state: string } | undefined,
  open: { id: string; version?: number; shift: string; check_out?: string | null } | undefined,
) {
  if (open && !open.check_out) return { kind: 'check-out' as const, id: open.id, version: open.version };
  if (shift && shift.state === 'planned')
    return { kind: 'check-in' as const, id: shift.id, version: shift.version };
  return null;
}

export const isReturned = (a: { state: string }) => a.state === 'returned';
