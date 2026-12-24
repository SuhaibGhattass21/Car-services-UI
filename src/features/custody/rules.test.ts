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
