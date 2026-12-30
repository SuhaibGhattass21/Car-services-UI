import {
  groups,
  isEvaluation,
  lastDays,
  mayDrill,
  mayRead,
  noRate,
  provisional,
  valueOf,
  visibleReports,
} from './rules';

test('a zero count shows no rate', () => {
  expect(noRate({ count: 0 })).toBe(true);
  expect(noRate({ count: 12 })).toBe(false);
  expect(noRate({})).toBe(false);
});

test('a period still open is provisional; one that has ended is final', () => {
  expect(provisional({ ends: '2026-12-31' }, '2026-12-24')).toBe(true);
  expect(provisional({ ends: '2026-12-24' }, '2026-12-24')).toBe(true);
  expect(provisional({ ends: '2026-12-01' }, '2026-12-24')).toBe(false);
});

test('money reports are Finance’s and the Executive’s; operating reports are the Manager’s and Finance’s', () => {
  expect(mayRead('profitability', ['Manager'])).toBe(false);
  expect(mayRead('profitability', ['Finance'])).toBe(true);
  expect(mayRead('funnel', ['Manager'])).toBe(true);
  expect(mayRead('funnel', ['CS'])).toBe(false);
  expect(visibleReports(['Executive'])).toHaveLength(13);
  expect(visibleReports(['Manager']).includes('payables')).toBe(false);
});

test('an Executive alone has no way into the records behind a number', () => {
  expect(mayDrill(['Executive'])).toBe(false);
  expect(mayDrill(['Executive', 'Manager'])).toBe(true);
});

test('evaluation and measured output are told apart', () => {
  const g = groups([{ group: 'evaluation' }, { group: 'output' }, { group: 'evaluation' }]);
  expect(g.map((x) => [x.group, x.rows.length])).toEqual([
    ['evaluation', 2],
    ['output', 1],
  ]);
  expect(isEvaluation({ group: 'evaluation' })).toBe(true);
});

test('the value is the quantity, or the signed amount as a number; nothing else is made up', () => {
  expect(valueOf({ value: 4 })).toBe(4);
  expect(valueOf({ signed_amount: -250 })).toBe(-250);
  expect(valueOf({})).toBeNull();
  expect(lastDays('2026-12-24', 30)).toEqual({ starts: '2026-11-24', ends: '2026-12-24' });
});

import { canAskAgain, canDownload, filtersOf, keep, stillWorking } from './rules';

test('only ready files download, only expired or failed ones are asked for again', () => {
  expect(canDownload({ state: 'ready', asset: 'a' })).toBe(true);
  expect(canDownload({ state: 'ready' })).toBe(false);
  expect(canDownload({ state: 'expired', asset: 'a' })).toBe(false);
  expect(canAskAgain({ state: 'expired' })).toBe(true);
  expect(canAskAgain({ state: 'ready' })).toBe(false);
  expect(stillWorking('running')).toBe(true);
  expect(stillWorking('ready')).toBe(false);
});

test('the session keeps ids and what was asked, newest first, without duplicates', () => {
  const none = { starts: '2026-01-01', ends: '2026-01-31' };
  const a = { id: 'a', report: 'funnel', format: 'pdf' as const, filters: none };
  const b = { id: 'b', report: 'quality', format: 'xlsx' as const, filters: none };
  expect(keep(keep([], a), b).map((x) => x.id)).toEqual(['b', 'a']);
  expect(keep([a, b], a).map((x) => x.id)).toEqual(['a', 'b']);
  expect(filtersOf({ starts: '2026-01-01', ends: '2026-01-31', department: null })).toEqual({
    starts: '2026-01-01',
    ends: '2026-01-31',
  });
});
