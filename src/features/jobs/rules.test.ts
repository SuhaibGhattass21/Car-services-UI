import { canClear, openHolds } from './rules';

test('only the owning department is offered the clear button', () => {
  const hold = { department: 'Finance' };
  expect(canClear(hold, ['Finance'])).toBe(true);
  expect(canClear(hold, ['Ops'])).toBe(false);
  expect(canClear(hold, ['Finance', 'Ops'])).toBe(true);
  expect(canClear(hold, ['CS'])).toBe(false);
});

test('a cleared hold cannot be cleared again', () => {
  expect(canClear({ department: 'Ops', cleared: '2026-12-20T10:00:00Z' }, ['Ops'])).toBe(false);
});

test('an owner we cannot read is left to the server, but only for roles that may touch holds', () => {
  const unknown = { department: '00000000-0000-4000-8000-000000009001' };
  expect(canClear(unknown, ['QC'])).toBe(true);
  expect(canClear(unknown, ['CS'])).toBe(false);
});

test('open holds are the ones not cleared', () => {
  expect(openHolds([{ cleared: null }, { cleared: '2026-12-20' }, {}])).toHaveLength(2);
});

import { bothLanguages, signature } from './rules';

test('a milestone needs both languages', () => {
  expect(bothLanguages({ message_ar: 'وصل الفريق', message_en: 'The team arrived' })).toBe(true);
  expect(bothLanguages({ message_ar: '  ', message_en: 'The team arrived' })).toBe(false);
  expect(bothLanguages({ message_ar: 'وصل الفريق', message_en: '' })).toBe(false);
});

test('two identical messages have the same signature, however the evidence is ordered', () => {
  const a = { code: 'arrived', message_ar: 'م', message_en: 'm', evidence: ['2', '1'] };
  expect(signature(a)).toBe(signature({ ...a, evidence: ['1', '2'], code: ' arrived ' }));
  expect(signature(a)).not.toBe(signature({ ...a, message_en: 'other' }));
});
