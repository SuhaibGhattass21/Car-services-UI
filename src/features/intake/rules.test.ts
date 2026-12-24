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
