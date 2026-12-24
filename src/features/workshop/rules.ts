export const dayStart = 8;
export const dayEnd = 20;
export const hours = Array.from({ length: dayEnd - dayStart }, (_, i) => dayStart + i);

/** Where a booking sits on one day's grid, as a share of the width. Hours are Cairo hours. Null if it is not on that day. */
export function place(
  r: { starts: string; ends: string },
  day: string,
  cairoHour: (iso: string) => { day: string; hour: number },
): { start: number; span: number } | null {
  const a = cairoHour(r.starts);
  const b = cairoHour(r.ends);
  if (a.day !== day && b.day !== day) return null;
  const from = a.day === day ? a.hour : dayStart;
  const to = b.day === day ? b.hour : dayEnd;
  const lo = Math.max(dayStart, from);
  const hi = Math.min(dayEnd, to);
  if (hi <= lo) return null;
  const total = dayEnd - dayStart;
  return { start: ((lo - dayStart) / total) * 100, span: ((hi - lo) / total) * 100 };
}

/** The line for the current time. Null outside the grid's hours or on another day. */
export const nowAt = (now: { day: string; hour: number }, day: string) =>
  now.day === day && now.hour >= dayStart && now.hour <= dayEnd
    ? ((now.hour - dayStart) / (dayEnd - dayStart)) * 100
    : null;

/** What a booking in the grid does when you act on it: only booked ones can be released or cancelled. */
export const canEnd = (state: string) => state === 'booked';

/** A drag across cells of one row becomes the form's start and end. The order of the two cells does not matter. */
export const rangeOf = (a: number, b: number) => ({ from: Math.min(a, b), to: Math.max(a, b) + 1 });
