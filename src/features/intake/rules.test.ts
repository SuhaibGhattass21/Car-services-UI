import { answeredCount, hasPlace } from './rules';

test('an address or a full pin is enough, half a pin is not', () => {
  expect(hasPlace({ address: 'Corniche, Smouha', lat: '', lon: '' })).toBe(true);
  expect(hasPlace({ address: '', lat: '31.2', lon: '29.9' })).toBe(true);
  expect(hasPlace({ address: '  ', lat: '31.2', lon: '' })).toBe(false);
  expect(hasPlace({ address: '', lat: 'x', lon: '29.9' })).toBe(false);
  expect(hasPlace({ address: '', lat: '', lon: '' })).toBe(false);
});

test('unknown and not applicable count as answers', () => {
  expect(answeredCount({ starts: 'yes', smoke: 'unknown', leak: 'na' })).toBe(3);
  expect(answeredCount({})).toBe(0);
});

import { blockerOf, isMine, stepFor } from './rules';

test('every request state has one next step and an owner', () => {
  expect(stepFor('submitted')).toEqual({ key: 'review', owner: 'Ops' });
  expect(stepFor('review')).toEqual({ key: 'review', owner: 'Ops' });
  expect(stepFor('fees')).toEqual({ key: 'fees', owner: 'Customer' });
  expect(stepFor('held')).toEqual({ key: 'deposit', owner: 'Finance' });
  expect(stepFor('confirmed')).toEqual({ key: 'job', owner: 'Nobody' });
  for (const s of ['declined', 'cancelled', 'whatever'])
    expect(stepFor(s)).toEqual({ key: 'closed', owner: 'Nobody' });
});

test('a step is mine only when I hold the owning role', () => {
  expect(isMine(stepFor('review'), ['Ops'])).toBe(true);
  expect(isMine(stepFor('review'), ['CS', 'Finance'])).toBe(false);
  expect(isMine(stepFor('held'), ['Finance'])).toBe(true);
  expect(isMine(stepFor('fees'), ['Ops', 'Finance', 'CS'])).toBe(false);
});

test('a blocker may name its department', () => {
  expect(blockerOf('deposit_unverified:Finance')).toEqual({
    code: 'deposit_unverified',
    department: 'Finance',
  });
  expect(blockerOf('no_vehicle')).toEqual({ code: 'no_vehicle', department: undefined });
});

import { canCancelRequest, reviewAction } from './rules';

test('one primary step at a time: classify, phone check, then decide', () => {
  expect(reviewAction('submitted', ['CS'], undefined, false)).toBe('classify');
  expect(reviewAction('submitted', ['CS'], undefined, true)).toBeNull();
  expect(reviewAction('submitted', ['Ops'], 'unassessed', true)).toBe('phone_check');
  expect(reviewAction('review', ['Ops'], 'required', true)).toBe('phone_check');
  expect(reviewAction('review', ['Ops'], 'complete', true)).toBe('decide');
  expect(reviewAction('review', ['Ops'], 'unneeded', true)).toBe('decide');
  expect(reviewAction('fees', ['Ops'], 'complete', true)).toBeNull();
  expect(reviewAction('review', ['Finance'], 'complete', true)).toBeNull();
});

test('a request can be cancelled only before it is confirmed', () => {
  for (const s of ['submitted', 'review', 'fees', 'held']) expect(canCancelRequest(s)).toBe(true);
  for (const s of ['confirmed', 'declined', 'cancelled']) expect(canCancelRequest(s)).toBe(false);
});

import { cairoSlot, dayList } from './rules';

test('a visit is listed under its Cairo day and hour, across the clock change', () => {
  // Egypt moves its clocks forward at midnight on 2026-04-24: 22:30Z on the 23rd is 01:30 on the 24th (+03:00).
  expect(cairoSlot('2026-04-23T22:30:00Z')).toEqual({ day: '2026-04-24', hour: 1, time: '01:30' });
  // The evening before the change it is still +02:00.
  expect(cairoSlot('2026-04-23T21:30:00Z')).toEqual({ day: '2026-04-23', hour: 23, time: '23:30' });
  // In winter 10:30Z is 12:30 Cairo.
  expect(cairoSlot('2026-12-20T10:30:00Z')).toEqual({ day: '2026-12-20', hour: 12, time: '12:30' });
});

test('the day list groups by hour and uses the confirmed time when there is one', () => {
  const visits = [
    { id: 'a', requested: '2026-12-20T08:10:00Z', confirmed: '2026-12-20T09:40:00Z' },
    { id: 'b', requested: '2026-12-20T07:55:00Z' },
    { id: 'c', requested: '2026-12-20T07:05:00Z' },
    { id: 'd', requested: '2026-12-21T07:05:00Z' },
  ];
  const list = dayList(visits, '2026-12-20');
  expect(list.map((h) => [h.hour, h.items.map((v) => v.id)])).toEqual([
    [9, ['c', 'b']],
    [11, ['a']],
  ]);
});
