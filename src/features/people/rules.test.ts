import { byEmployment, mayAdd, maySuspend, periodOf } from './rules';

test('HR adds people; HR and the Super Admin suspend an active one', () => {
  expect(mayAdd(['HR'])).toBe(true);
  expect(mayAdd(['SA'])).toBe(false);
  expect(maySuspend(['SA'], { active: true })).toBe(true);
  expect(maySuspend(['HR'], { active: true })).toBe(true);
  expect(maySuspend(['HR'], { active: false })).toBe(false);
  expect(maySuspend(['CS'], { active: true })).toBe(false);
});

test('the list narrows by employment type', () => {
  const rows = [{ employment: 'employee' }, { employment: 'contractor' }, { employment: 'employee' }];
  expect(byEmployment(rows, 'contractor')).toHaveLength(1);
  expect(byEmployment(rows, '')).toHaveLength(3);
});

test('the period is open ended without an end date', () => {
  expect(periodOf({ start_date: '2026-01-01' })).toEqual({ from: '2026-01-01', to: null });
  expect(periodOf({ start_date: '2026-01-01', end_date: '2026-12-31' }).to).toBe('2026-12-31');
});

import {
  approvedLeaveOver,
  crossesMidnight,
  lengthHours,
  overlaps,
  segment,
  shiftWeek,
  weekOf,
} from './rules';

test('a week starts on Saturday and holds seven days', () => {
  expect(weekOf('2026-12-24')).toEqual([
    '2026-12-19',
    '2026-12-20',
    '2026-12-21',
    '2026-12-22',
    '2026-12-23',
    '2026-12-24',
    '2026-12-25',
  ]);
  expect(weekOf('2026-12-19')[0]).toBe('2026-12-19');
  expect(shiftWeek('2026-12-19', 1)).toBe('2026-12-26');
});

test('a night shift across the clock change keeps its length', () => {
  // Egypt moves its clocks forward at the start of 24 April 2026: the wall clock jumps but the shift is still eight hours.
  expect(lengthHours({ starts: '2026-04-23T20:00:00Z', ends: '2026-04-24T04:00:00Z' })).toBe(8);
});

test('a night shift is drawn across midnight: the end of one day and the start of the next', () => {
  const day1 = { start: Date.parse('2026-12-21T22:00:00Z'), end: Date.parse('2026-12-22T22:00:00Z') };
  const day2 = { start: Date.parse('2026-12-22T22:00:00Z'), end: Date.parse('2026-12-23T22:00:00Z') };
  const shift = { starts: '2026-12-22T18:00:00Z', ends: '2026-12-23T02:00:00Z' };
  const a = segment(shift, day1)!;
  const b = segment(shift, day2)!;
  expect(a.start + a.span).toBeCloseTo(100);
  expect(b.start).toBe(0);
  expect(a.span + b.span).toBeCloseTo((8 / 24) * 100);
  expect(
    crossesMidnight(shift, (i) => new Date(Date.parse(i) + 2 * 3_600_000).toISOString().slice(0, 10)),
  ).toBe(true);
});

test('a day with 23 hours still adds up to the whole', () => {
  const day = { start: Date.parse('2026-04-23T22:00:00Z'), end: Date.parse('2026-04-24T21:00:00Z') };
  expect(segment({ starts: '2026-04-23T22:00:00Z', ends: '2026-04-24T21:00:00Z' }, day)).toEqual({
    start: 0,
    span: 100,
  });
});

test('approved leave over a planned shift is found; pending or another person is not', () => {
  const leave = [
    { staff: 'a', starts: '2026-12-22T00:00:00Z', ends: '2026-12-24T00:00:00Z', state: 'approved' },
    { staff: 'b', starts: '2026-12-22T00:00:00Z', ends: '2026-12-24T00:00:00Z', state: 'approved' },
  ];
  const range = { starts: '2026-12-23T08:00:00Z', ends: '2026-12-23T16:00:00Z' };
  expect(approvedLeaveOver(leave, 'a', range)).toBeDefined();
  expect(approvedLeaveOver(leave, 'c', range)).toBeUndefined();
  expect(approvedLeaveOver([{ ...leave[0]!, state: 'pending' }], 'a', range)).toBeUndefined();
  expect(
    overlaps(
      { starts: '2026-01-01T00:00:00Z', ends: '2026-01-02T00:00:00Z' },
      { starts: '2026-01-02T00:00:00Z', ends: '2026-01-03T00:00:00Z' },
    ),
  ).toBe(false);
});

import { complete, mayReview, minutesBetween, tally } from './rules';

test('the difference is in whole minutes, signed, and carries no judgement', () => {
  expect(minutesBetween('2026-12-22T07:00:00Z', '2026-12-22T07:12:00Z')).toBe(12);
  expect(minutesBetween('2026-12-22T07:00:00Z', '2026-12-22T06:55:00Z')).toBe(-5);
  expect(minutesBetween('2026-12-22T07:00:00Z', '2026-12-22T07:00:20Z')).toBe(0);
});

test('only a submitted record with both times can be approved with others', () => {
  expect(complete({ state: 'submitted', check_in: 'a', check_out: 'b' })).toBe(true);
  expect(complete({ state: 'submitted', check_in: 'a' })).toBe(false);
  expect(complete({ state: 'open', check_in: 'a', check_out: 'b' })).toBe(false);
  expect(mayReview(['Manager'])).toBe(true);
  expect(mayReview(['HR'])).toBe(false);
});

test('the tally names those that failed', () => {
  const t = tally([
    { name: 'Mona', ok: true },
    { name: 'Omar', ok: false, why: 'Not your report' },
  ]);
  expect(t.approved).toEqual(['Mona']);
  expect(t.failed).toEqual([{ name: 'Omar', ok: false, why: 'Not your report' }]);
});

import { mayDecide, touchedShifts } from './rules';

test('a leave request touches the planned and active shifts of that person that overlap it', () => {
  const leave = { staff: 'a', starts: '2026-12-22T00:00:00Z', ends: '2026-12-23T00:00:00Z' };
  const shifts = [
    { staff: 'a', starts: '2026-12-22T08:00:00Z', ends: '2026-12-22T16:00:00Z', state: 'planned' },
    { staff: 'a', starts: '2026-12-22T08:00:00Z', ends: '2026-12-22T16:00:00Z', state: 'cancelled' },
    { staff: 'b', starts: '2026-12-22T08:00:00Z', ends: '2026-12-22T16:00:00Z', state: 'planned' },
    { staff: 'a', starts: '2026-12-25T08:00:00Z', ends: '2026-12-25T16:00:00Z', state: 'planned' },
  ];
  expect(touchedShifts(shifts, leave)).toHaveLength(1);
  expect(mayDecide(['Manager'])).toBe(true);
  expect(mayDecide(['HR'])).toBe(false);
});

import {
  canVerify,
  expiryFirst,
  groupBy,
  isExpired,
  mayEvaluate,
  mayManageTraining,
  provisionalPeriod,
} from './rules';

test('trainings are listed with the soonest expiry first, no-expiry last, expired ones kept', () => {
  const rows = [{ id: 'c' }, { id: 'a', expires: '2026-01-01' }, { id: 'b', expires: '2027-01-01' }];
  expect(expiryFirst(rows).map((r) => r.id)).toEqual(['a', 'b', 'c']);
  expect(isExpired({ state: 'verified', expires: '2026-01-01' }, Date.parse('2026-06-01'))).toBe(true);
  expect(isExpired({ state: 'expired' }, 0)).toBe(true);
  expect(isExpired({ state: 'verified', expires: '2027-01-01' }, Date.parse('2026-06-01'))).toBe(false);
});

test('verification needs a completed training with proof', () => {
  expect(canVerify({ state: 'completed', proof: 'p' })).toBe(true);
  expect(canVerify({ state: 'completed' })).toBe(false);
  expect(canVerify({ state: 'assigned', proof: 'p' })).toBe(false);
  expect(mayManageTraining(['HR'])).toBe(true);
  expect(mayEvaluate(['Manager'])).toBe(true);
});

test('grouping keeps each key once, and an open period is provisional', () => {
  expect(
    groupBy([{ s: 'a' }, { s: 'b' }, { s: 'a' }], (x) => x.s).map((g) => [g.key, g.items.length]),
  ).toEqual([
    ['a', 2],
    ['b', 1],
  ]);
  expect(provisionalPeriod({ ends: '2026-12-31' }, '2026-12-24')).toBe(true);
  expect(provisionalPeriod({ ends: '2026-12-01' }, '2026-12-24')).toBe(false);
});

import { checkAction, clockOffset, currentShift, serverNow } from './rules';

test('the time shown is the server’s: the device clock plus its offset', () => {
  const offset = clockOffset({ serverMs: 10_000, deviceMs: 4_000 });
  expect(offset).toBe(6_000);
  expect(serverNow(offset, 5_000)).toBe(11_000);
});

test('today’s shift is the soonest one not yet over', () => {
  const shifts = [
    { starts: '2026-12-24T08:00:00Z', ends: '2026-12-24T10:00:00Z', state: 'completed' },
    { starts: '2026-12-24T12:00:00Z', ends: '2026-12-24T20:00:00Z', state: 'planned' },
    { starts: '2026-12-25T08:00:00Z', ends: '2026-12-25T16:00:00Z', state: 'planned' },
  ];
  expect(currentShift(shifts, Date.parse('2026-12-24T11:00:00Z'))).toBe(shifts[1]);
  expect(currentShift(shifts, Date.parse('2026-12-26T00:00:00Z'))).toBeUndefined();
});

test('there is one button: check in, or check out once an interval is open', () => {
  expect(checkAction({ id: 's', version: 2, state: 'planned' }, undefined)).toEqual({
    kind: 'check-in',
    id: 's',
    version: 2,
  });
  expect(checkAction({ id: 's', version: 2, state: 'active' }, { id: 'a', version: 5, shift: 's' })).toEqual({
    kind: 'check-out',
    id: 'a',
    version: 5,
  });
  expect(
    checkAction(
      { id: 's', version: 2, state: 'active' },
      { id: 'a', version: 5, shift: 's', check_out: 'x' },
    ),
  ).toBeNull();
  expect(checkAction(undefined, undefined)).toBeNull();
});
