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
