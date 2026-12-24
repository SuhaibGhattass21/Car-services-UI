import { byKind, capabilitiesOf, mayReadCommercial, mayWrite } from './rules';

test('only Procurement writes, and only Finance and Procurement read prices and terms', () => {
  expect(mayWrite(['Proc'])).toBe(true);
  expect(mayWrite(['Ops'])).toBe(false);
  expect(mayReadCommercial(['Finance'])).toBe(true);
  expect(mayReadCommercial(['Proc'])).toBe(true);
  expect(mayReadCommercial(['Ops'])).toBe(false);
});

test('capabilities are shown as words whatever shape they arrive in', () => {
  expect(capabilitiesOf(['Brakes', 'Electrical'])).toEqual(['Brakes', 'Electrical']);
  expect(capabilitiesOf([{ name: 'Tow' }, 3])).toEqual(['Tow']);
  expect(capabilitiesOf({ Brakes: true })).toEqual(['Brakes']);
  expect(capabilitiesOf(null)).toEqual([]);
});

test('the directory is grouped by kind, empty groups left out', () => {
  expect(
    byKind([{ kind: 'tow' }, { kind: 'workshop' }, { kind: 'tow' }]).map((g) => [g.kind, g.items.length]),
  ).toEqual([
    ['workshop', 1],
    ['tow', 2],
  ]);
});

import { mayCancel, mayMark, maySource, mayRequest, stillValid } from './rules';

test('only sourcing or reversible requests can be marked, and a requester is Technical, a sourcer Proc', () => {
  expect(mayMark('sourcing', 'unavailable')).toBe(true);
  expect(mayMark('requested', 'available')).toBe(false);
  expect(mayMark('unavailable', 'available')).toBe(true);
  expect(mayMark('available', 'unavailable')).toBe(true);
  expect(mayMark('issued', 'unavailable')).toBe(false);
  expect(mayCancel('ordered')).toBe(false);
  expect(mayCancel('sourcing')).toBe(true);
  expect(mayRequest(['Technical'])).toBe(true);
  expect(maySource(['Technical'])).toBe(false);
});

test('an offer is valid until its end date', () => {
  const now = new Date('2026-12-22T12:00:00Z').getTime();
  expect(stillValid({}, now)).toBe(true);
  expect(stillValid({ valid_until: '2026-12-23T00:00:00Z' }, now)).toBe(true);
  expect(stillValid({ valid_until: '2026-12-21T00:00:00Z' }, now)).toBe(false);
});

import {
  cleanFor,
  gates,
  mayAuthorize,
  mayCancelPurchase,
  mayClose,
  mayOrder,
  mayRevise,
  readsManagerView,
} from './rules';

test('a job purchase has three gates, an internal one has none', () => {
  expect(gates({ kind: 'internal', state: 'draft' }, [])).toBeNull();
  expect(gates({ kind: 'job', state: 'draft' }, [])).toEqual({
    customer: 'unknown',
    deposit: 'unknown',
    authorization: 'open',
  });
  expect(gates({ kind: 'job', state: 'approved' }, ['deposit:Finance'])).toEqual({
    customer: 'unknown',
    deposit: 'open',
    authorization: 'met',
  });
  expect(gates({ kind: 'job', state: 'ordered' }, [])).toEqual({
    customer: 'met',
    deposit: 'met',
    authorization: 'met',
  });
});

test('who may do what to an order, by its state', () => {
  expect(mayAuthorize(['ProcManager'], 'draft')).toBe(true);
  expect(mayAuthorize(['Proc'], 'draft')).toBe(false);
  expect(mayOrder(['Proc'], 'approved')).toBe(true);
  expect(mayOrder(['Proc'], 'draft')).toBe(false);
  expect(mayRevise(['Proc'], 'ordered')).toBe(false);
  expect(mayCancelPurchase(['ProcManager'], 'approved')).toBe(false);
  expect(mayClose(['Proc'], 'partial')).toBe(true);
  expect(readsManagerView(['ProcManager'])).toBe(true);
  expect(readsManagerView(['ProcManager', 'Proc'])).toBe(false);
});

test('an internal order drops any quote line it was given', () => {
  const lines = [{ quote_line: 'q', description: 'Oil', qty: 1, unit: 'l', cost: 10 }];
  expect(cleanFor('internal', lines)).toEqual([{ description: 'Oil', qty: 1, unit: 'l', cost: 10 }]);
  expect(cleanFor('job', lines)).toEqual(lines);
});

import { defaultsOf, marks, needsOriginal, needsReason, reversible } from './rules';

test('a reversal points at its original and says why; a return says why', () => {
  expect(needsOriginal('reverse_issue')).toBe(true);
  expect(needsOriginal('issue')).toBe(false);
  expect(needsReason('return')).toBe(true);
  expect(needsReason('receive')).toBe(false);
  expect(defaultsOf('issue')).toEqual({ source: 'stock', destination: 'work' });
});

test('only an issue that has not been reversed can be reversed', () => {
  const m = [
    { id: 'a', kind: 'issue' },
    { id: 'b', kind: 'issue' },
    { id: 'c', kind: 'reverse_issue', original: 'a' },
    { id: 'd', kind: 'receive' },
  ];
  expect(reversible(m).map((x) => x.id)).toEqual(['b']);
});

test('unit marks never exceed the cap and never go below zero', () => {
  expect(marks(3)).toBe(3);
  expect(marks(40)).toBe(12);
  expect(marks(-2)).toBe(0);
  expect(marks(2.9)).toBe(2);
});
