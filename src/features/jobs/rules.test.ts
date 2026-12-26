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

import { closingList, menuActions, primaryAction } from './rules';

test('the closing list reads work, quality, money and return from the records', () => {
  const base = {
    work: [{ id: 'w', state: 'completed' }],
    reports: [{ work: 'w', result: 'pass' }],
    invoices: [{ state: 'settled' }],
    custody: false,
    returned: false,
  };
  expect(closingList(base).map((s) => s.state)).toEqual(['done', 'done', 'done', 'na']);
  expect(
    closingList({ ...base, reports: [], invoices: [{ state: 'issued' }], custody: true }).map((s) => s.state),
  ).toEqual(['done', 'open', 'open', 'open']);
  expect(closingList({ ...base, invoices: [{ state: 'superseded' }, { state: 'settled' }] })[2]!.state).toBe(
    'done',
  );
  expect(closingList({ ...base, work: [{ id: 'w', state: 'in_progress' }] })[0]!.state).toBe('open');
  expect(closingList({ ...base, work: [] })[0]!.state).toBe('na');
});

test('release is for jobs without custody; a custody job is closed after its return', () => {
  expect(primaryAction({ state: 'ready' }, ['Ops'])).toBe('release');
  expect(primaryAction({ state: 'ready', custody: 'c' }, ['Ops'])).toBe('close');
  expect(primaryAction({ state: 'released' }, ['Ops'])).toBe('close');
  expect(primaryAction({ state: 'released' }, ['CS'])).toBeNull();
  expect(primaryAction({ state: 'closed' }, ['Ops'])).toBeNull();
});

test('terminate and reclassify only while open; reopen is the manager’s, on a closed job', () => {
  expect(menuActions({ state: 'active' }, ['Ops'])).toMatchObject({
    terminate: true,
    reclassify: true,
    reopen: false,
  });
  expect(menuActions({ state: 'closed' }, ['Ops'])).toMatchObject({ terminate: false, reopen: false });
  expect(menuActions({ state: 'closed' }, ['Manager'])).toMatchObject({ reopen: true });
  expect(menuActions({ state: 'terminated' }, ['Ops', 'Manager'])).toMatchObject({
    terminate: false,
    linked: false,
    reopen: false,
  });
});
