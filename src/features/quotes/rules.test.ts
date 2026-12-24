import { hasServerTotals, lineComplete, mayReadFull } from './rules';

test('only Finance loads the full quotation', () => {
  expect(mayReadFull(['Finance'])).toBe(true);
  for (const role of ['Technical', 'Proc', 'Ops', 'CS', 'Workshop']) expect(mayReadFull([role])).toBe(false);
});

test('a total exists only once the server has returned one', () => {
  expect(hasServerTotals({ state: 'draft', total: undefined as never })).toBe(false);
  expect(hasServerTotals({ state: 'draft', total: 0 })).toBe(true);
  expect(hasServerTotals({ state: 'approved', total: 250000 })).toBe(true);
});

const line = {
  work: 'w',
  kind: 'part',
  description: 'Pads',
  qty: '2',
  unit: 'set',
  cost: 10000,
  selling: 15000,
  discount: 0,
  fee: 500,
};
test('a line needs every typed figure, and zero counts as typed', () => {
  expect(lineComplete(line)).toBe(true);
  expect(lineComplete({ ...line, fee: null })).toBe(false);
  expect(lineComplete({ ...line, qty: '0' })).toBe(false);
  expect(lineComplete({ ...line, qty: '1.5' })).toBe(true);
  expect(lineComplete({ ...line, description: ' ' })).toBe(false);
  expect(lineComplete({ ...line, discount: 0, fee: 0 })).toBe(true);
});

import { actionsFor, isReplaced, orderRevisions, revisionChanges } from './rules';

const rev = (revision: number, state: string, over: object = {}) => ({
  id: `q${revision}`,
  ref: `Q-${revision}`,
  revision,
  kind: 'repair' as const,
  state: state as never,
  expires: '2026-12-30T00:00:00Z',
  ...over,
});

test('revisions are listed newest first, and an older unaccepted one is replaced', () => {
  const all = [rev(1, 'invalidated'), rev(2, 'accepted'), rev(3, 'published')];
  expect(orderRevisions(all).map((r) => r.revision)).toEqual([3, 2, 1]);
  expect(all.map((r) => isReplaced(r, all))).toEqual([true, false, false]);
});

test('what changed between two revisions is read from what a revision list carries', () => {
  expect(
    revisionChanges(rev(1, 'invalidated'), rev(2, 'draft', { expires: '2027-01-10T00:00:00Z' })),
  ).toEqual([
    { path: 'expires', before: '2026-12-30T00:00:00Z', now: '2027-01-10T00:00:00Z' },
    { path: 'state', before: 'invalidated', now: 'draft' },
  ]);
  expect(revisionChanges(rev(1, 'draft'), rev(1, 'draft'))).toEqual([]);
});

test('each state offers its step to the role that takes it', () => {
  expect(actionsFor('draft', ['Technical'])).toEqual(['submit']);
  expect(actionsFor('draft', ['Ops'])).toEqual([]);
  expect(actionsFor('review', ['Finance'])).toEqual(['review']);
  expect(actionsFor('review', ['Technical'])).toEqual([]);
  expect(actionsFor('approved', ['Ops'])).toEqual(['publish']);
  expect(actionsFor('approved', ['Finance'])).toEqual([]);
  expect(actionsFor('published', ['Ops'])).toEqual(['invalidate', 'expire']);
  expect(actionsFor('published', ['Proc'])).toEqual(['invalidate']);
  expect(actionsFor('accepted', ['Ops'])).toEqual([]);
});
