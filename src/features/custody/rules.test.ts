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
