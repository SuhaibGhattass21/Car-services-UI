import { kindsOf, oneSubject, validWindow } from './rules';

test('a session tracks exactly one subject', () => {
  expect(oneSubject({ unit: 'u' })).toBe(true);
  expect(oneSubject({ job: 'j' })).toBe(true);
  expect(oneSubject({})).toBe(false);
  expect(oneSubject({ unit: 'u', vehicle: 'v' })).toBe(false);
});

test('subjects are told apart by the sessions that track them', () => {
  const kinds = kindsOf([{ unit: 'u1' }, { vehicle: 'v1' }, { unit: 'u2', vehicle: undefined }]);
  expect([kinds.get('u1'), kinds.get('v1'), kinds.get('u2'), kinds.get('x')]).toEqual([
    'unit',
    'vehicle',
    'unit',
    undefined,
  ]);
});

test('a trace window must start before it ends', () => {
  expect(validWindow('2026-12-20T08:00:00Z', '2026-12-20T09:00:00Z')).toBe(true);
  expect(validWindow('2026-12-20T09:00:00Z', '2026-12-20T09:00:00Z')).toBe(false);
  expect(validWindow(null, '2026-12-20T09:00:00Z')).toBe(false);
});
