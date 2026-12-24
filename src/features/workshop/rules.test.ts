import { canEnd, dayEnd, dayStart, hours, nowAt, place, rangeOf } from './rules';

const at = (iso: string) => ({
  day: iso.slice(0, 10),
  hour: Number(iso.slice(11, 13)) + Number(iso.slice(14, 16)) / 60,
});

test('the grid covers the working hours', () => {
  expect(hours[0]).toBe(dayStart);
  expect(hours.at(-1)).toBe(dayEnd - 1);
});

test('a booking sits where its hours are, as a share of the day', () => {
  expect(place({ starts: '2026-12-22T10:00', ends: '2026-12-22T12:00' }, '2026-12-22', at)).toEqual({
    start: ((10 - dayStart) / 12) * 100,
    span: (2 / 12) * 100,
  });
  expect(place({ starts: '2026-12-21T10:00', ends: '2026-12-21T12:00' }, '2026-12-22', at)).toBeNull();
});

test('a booking that crosses midnight is clipped to the day shown', () => {
  const p = place({ starts: '2026-12-22T18:00', ends: '2026-12-23T02:00' }, '2026-12-22', at)!;
  expect(p.start + p.span).toBeCloseTo(100);
});

test('the current-time line only shows inside the grid on its own day', () => {
  expect(nowAt({ day: '2026-12-22', hour: 14 }, '2026-12-22')).toBe(50);
  expect(nowAt({ day: '2026-12-22', hour: 23 }, '2026-12-22')).toBeNull();
  expect(nowAt({ day: '2026-12-21', hour: 14 }, '2026-12-22')).toBeNull();
});

test('only a booked reservation can be released or cancelled', () => {
  expect(canEnd('booked')).toBe(true);
  expect(canEnd('released')).toBe(false);
  expect(canEnd('cancelled')).toBe(false);
});

test('a drag from either end gives the same range', () => {
  expect(rangeOf(10, 12)).toEqual({ from: 10, to: 13 });
  expect(rangeOf(12, 10)).toEqual({ from: 10, to: 13 });
});
