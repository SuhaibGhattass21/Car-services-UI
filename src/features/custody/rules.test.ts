import { legEvents, legOrder, mayChange, underWay } from './rules';

test('a leg cannot depart before it is authorised, and only the first two states can be cancelled', () => {
  expect(legEvents('planned')).toEqual(['authorize', 'cancel']);
  expect(legEvents('planned')).not.toContain('depart');
  expect(legEvents('authorized')).toEqual(['depart', 'cancel']);
  expect(legEvents('moving')).toEqual(['arrive']);
  expect(legEvents('arrived')).toEqual(['complete']);
  expect(legEvents('completed')).toEqual([]);
  expect(legEvents('cancelled')).toEqual([]);
});

test('movements are read in planned order and the light belongs to the leg under way', () => {
  const legs = [
    { id: 'b', planned: '2026-12-22T10:00:00Z', state: 'planned' },
    { id: 'a', planned: '2026-12-21T10:00:00Z', state: 'moving' },
  ];
  expect(legOrder(legs).map((l) => l.id)).toEqual(['a', 'b']);
  expect(underWay(legs)?.id).toBe('a');
});

test('only Operations plans or moves a leg; Customer Service reads', () => {
  expect(mayChange(['Ops'])).toBe(true);
  expect(mayChange(['CS'])).toBe(false);
});

import { sealNeeds, seats, signatureState, stampOf } from './rules';

test('sealing needs a pin or an exception in its place', () => {
  expect(sealNeeds({}, {})).toBe('pin');
  expect(sealNeeds({ pin_at: '2026-12-20T09:00:00Z' }, {})).toBeNull();
  expect(sealNeeds({}, { pin_at: '2026-12-20T09:00:00Z' })).toBeNull();
  expect(sealNeeds({ exception: 'e' }, {})).toBeNull();
  expect(sealNeeds({}, { exception: ' ' })).toBe('pin');
});

test('a signature of an older digest no longer counts', () => {
  expect(signatureState({ digest: 'aaa' }, 'aaa')).toBe('signed');
  expect(signatureState({ digest: 'aaa' }, 'bbb')).toBe('invalid');
  expect(seats([{ capacity: 'customer', digest: 'aaa' }], 'bbb')).toEqual({
    customer: 'invalid',
    field: 'waiting',
  });
  expect(
    seats(
      [
        { capacity: 'customer', digest: 'a' },
        { capacity: 'field', digest: 'a' },
      ],
      'a',
    ),
  ).toEqual({ customer: 'signed', field: 'signed' });
  expect(seats([], 'a')).toEqual({ customer: 'waiting', field: 'waiting' });
});

test('the stamp shows the first characters of the digest', () => {
  expect(stampOf('abcdef0123456789')).toBe('abcdef01');
  expect(stampOf(undefined)).toBe('');
});

import { compare, previousOf, verifyNeeds } from './rules';

test('before and after are compared section by section and only the differing ones are marked', () => {
  const rows = compare({ exterior: 'Clean', mileage: 100 }, { exterior: 'Scratch on door', mileage: 100 });
  expect(rows.find((r) => r.field === 'exterior')).toMatchObject({
    changed: true,
    before: 'Clean',
    now: 'Scratch on door',
  });
  expect(rows.find((r) => r.field === 'mileage')!.changed).toBe(false);
  expect(compare(undefined, { keys: 'Two' }).find((r) => r.field === 'keys')).toMatchObject({
    before: null,
    now: 'Two',
    changed: true,
  });
});

test('the previous packet is the latest verified one captured before this one', () => {
  const v = [
    { id: 'a', captured: '2026-12-18T00:00:00Z' },
    { id: 'b', captured: '2026-12-19T00:00:00Z' },
    { id: 'c', captured: '2026-12-21T00:00:00Z' },
  ];
  expect(previousOf({ id: 'x', captured: '2026-12-20T00:00:00Z' }, v)?.id).toBe('b');
  expect(previousOf({ id: 'x', captured: '2026-12-01T00:00:00Z' }, v)).toBeUndefined();
});

test('a missing signature needs the exception before approval', () => {
  expect(verifyNeeds({ customer: 'signed', field: 'signed' }, '')).toBeNull();
  expect(verifyNeeds({ customer: 'signed', field: 'waiting' }, '')).toBe('exception');
  expect(verifyNeeds({ customer: 'invalid', field: 'signed' }, 'e1')).toBeNull();
});

import { byDay, outcomesOf } from './rules';

test('a failed delivery can only be rescheduled, a completed one has nothing left', () => {
  expect(outcomesOf('planned')).toEqual(['complete', 'reschedule', 'fail']);
  expect(outcomesOf('failed')).toEqual(['reschedule']);
  expect(outcomesOf('completed')).toEqual([]);
  expect(outcomesOf('unknown')).toEqual([]);
});

test('deliveries are listed by day, earliest first', () => {
  const g = byDay(
    [
      { planned: '2026-12-22T10:00:00Z' },
      { planned: '2026-12-21T12:00:00Z' },
      { planned: '2026-12-21T08:00:00Z' },
    ],
    (iso) => iso.slice(0, 10),
  );
  expect(g.map((x) => [x.day, x.items.length])).toEqual([
    ['2026-12-21', 2],
    ['2026-12-22', 1],
  ]);
  expect(g[0]!.items[0]!.planned).toBe('2026-12-21T08:00:00Z');
});
