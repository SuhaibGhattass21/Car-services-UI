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
