import { mayAssess, mayClose, mayOpen, mayResolve, queueOrder } from './rules';

test('callbacks come first, then oldest first, and closed cases last', () => {
  const rows = [
    { id: 'a', kind: 'complaint', state: 'open', opened: '2026-12-01' },
    { id: 'b', kind: 'callback', state: 'open', opened: '2026-12-10' },
    { id: 'c', kind: 'complaint', state: 'closed', opened: '2026-11-01' },
    { id: 'd', kind: 'dispute', state: 'review', opened: '2026-11-20' },
  ];
  expect(queueOrder(rows).map((r) => r.id)).toEqual(['b', 'd', 'a', 'c']);
});

test('closing needs a resolution first', () => {
  expect(mayClose(['CS'], { state: 'review' })).toBe(false);
  expect(mayClose(['CS'], { state: 'resolved' })).toBe(false);
  expect(mayClose(['CS'], { state: 'resolved', resolution: 'Re-checked, fixed' })).toBe(true);
  expect(mayClose(['Finance'], { state: 'resolved', resolution: 'x' })).toBe(false);
});

test('who may assess, resolve and open a case', () => {
  expect(mayAssess(['Ops'], 'open')).toBe(true);
  expect(mayAssess(['Ops'], 'resolved')).toBe(false);
  expect(mayResolve(['Manager'], 'review')).toBe(true);
  expect(mayResolve(['Ops'], 'review')).toBe(false);
  expect(mayOpen(['Finance'])).toBe(true);
  expect(mayOpen(['Manager'])).toBe(false);
});

import { claimStep, mayDecideClaim, mayOpenClaim, mayRecordWarranty, termsOf } from './rules';

test('a claim is reviewed, then decided, and a decided one is final', () => {
  expect(claimStep({ decision: 'pending' })).toBe('review');
  expect(claimStep({ decision: 'pending', reviewer: 'r', eligibility: 'Covered' })).toBe('decide');
  expect(claimStep({ decision: 'accepted', reviewer: 'r' })).toBe('done');
});

test('terms are kept exactly as recorded; blank means none', () => {
  expect(termsOf({ terms: '  12 months,\nparts only ' })).toBe('  12 months,\nparts only ');
  expect(termsOf({ terms: '   ' })).toBeNull();
  expect(termsOf(null)).toBeNull();
});

test('who may record terms, open a claim and decide it', () => {
  expect(mayRecordWarranty(['Technical'])).toBe(true);
  expect(mayRecordWarranty(['Finance'])).toBe(false);
  expect(mayOpenClaim(['CS'])).toBe(true);
  expect(mayOpenClaim(['Technical'])).toBe(false);
  expect(mayDecideClaim(['Manager'])).toBe(true);
  expect(mayDecideClaim(['CS'])).toBe(false);
});

import { isLow, ratingSummary } from './rules';

test('unanswered invitations are counted apart from scores', () => {
  const r = ratingSummary([{ score: 5, responded: 'x' }, { score: 3, responded: 'y' }, {}, {}]);
  expect([r.answered, r.waiting, r.average, r.provisional]).toEqual([2, 2, 4, true]);
});

test('no answers means no average, and nothing waiting means it is final', () => {
  expect(ratingSummary([{}, {}]).average).toBeNull();
  expect(ratingSummary([]).average).toBeNull();
  const done = ratingSummary([{ score: 4, responded: 'x' }]);
  expect([done.average, done.provisional]).toEqual([4, false]);
});

test('a low score is two or less', () => {
  expect(isLow({ score: 2 })).toBe(true);
  expect(isLow({ score: 3 })).toBe(false);
  expect(isLow({})).toBe(false);
});
