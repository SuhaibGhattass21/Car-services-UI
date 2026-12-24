import { duplicatesOf, paymentComplete } from './rules';

test('a repeated reference is found regardless of case and spacing, and never counts itself', () => {
  const all = [
    { id: 'a', transaction_ref: 'IP-1001', state: 'verified' as const },
    { id: 'b', transaction_ref: ' ip-1001 ', state: 'pending' as const },
    { id: 'c', transaction_ref: 'IP-2', state: 'pending' as const },
    { id: 'd', transaction_ref: undefined, state: 'pending' as const },
  ];
  expect(duplicatesOf(all[1]!, all).map((p) => p.id)).toEqual(['a']);
  expect(duplicatesOf(all[2]!, all)).toEqual([]);
  expect(duplicatesOf(all[3]!, all)).toEqual([]);
});

test('InstaPay needs a reference and proof, cash needs neither', () => {
  expect(paymentComplete({ method: 'cash' })).toBe(true);
  expect(paymentComplete({ method: 'instapay', transaction_ref: 'x' })).toBe(false);
  expect(paymentComplete({ method: 'instapay', proof: 'a1' })).toBe(false);
  expect(paymentComplete({ method: 'instapay', transaction_ref: 'x', proof: 'a1' })).toBe(true);
});

import { invoiceDifference, invoiced } from './rules';

test('charges on an invoice that still stands cannot be picked again, a replaced invoice frees them', () => {
  const lines = [
    { invoice: 'i1', quote_line: 'q1' },
    { invoice: 'i1', component: 'c1' },
    { invoice: 'old', quote_line: 'q2' },
  ];
  const taken = invoiced(lines, [
    { id: 'i1', state: 'issued' },
    { id: 'old', state: 'superseded' },
  ]);
  expect([...taken].sort()).toEqual(['c1', 'q1']);
});

test('a correction shows what changed: totals and lines by description', () => {
  const a = {
    discount: 0,
    taxes: 0,
    total: 1500,
    lines: [
      { description: 'Pads', total: 1000 },
      { description: 'Labour', total: 500 },
    ],
  };
  const b = {
    discount: 100,
    taxes: 0,
    total: 1300,
    lines: [
      { description: 'Pads', total: 800 },
      { description: 'Labour', total: 500 },
    ],
  };
  expect(invoiceDifference(a, b)).toEqual([
    { path: 'discount', before: 0, now: 100 },
    { path: 'line:Pads', before: 1000, now: 800 },
    { path: 'total', before: 1500, now: 1300 },
  ]);
});

import { allocationsFrom, usedBy } from './rules';

test('only rows with an amount are sent, each on its own kind of charge', () => {
  expect(
    allocationsFrom(
      { a: 5_000, b: null, c: 0, d: 2_000 },
      { a: 'invoice_line', b: 'invoice_line', c: 'component', d: 'component' },
    ),
  ).toEqual([
    { invoice_line: 'a', amount: 5_000 },
    { component: 'd', amount: 2_000 },
  ]);
});

test('a charge paid by an allocation that was not reversed is used; a reversed one is free again', () => {
  expect(
    [
      ...usedBy([{ component: 'f1' }, { invoice_line: 'l1', reversed_by: 'x' }, { invoice_line: 'l2' }]),
    ].sort(),
  ).toEqual(['f1', 'l2']);
});

import {
  againstOne,
  mayApplyAdjustment,
  mayReadAdjustments,
  mayRequestAdjustment,
  needsDestination,
  resultUnknown,
} from './rules';

test('Finance starts and applies, the manager and Super Admin read', () => {
  expect(mayRequestAdjustment(['Finance'])).toBe(true);
  expect(mayApplyAdjustment(['Finance'], 'approved')).toBe(true);
  expect(mayApplyAdjustment(['Finance'], 'requested')).toBe(false);
  expect(mayApplyAdjustment(['FinanceManager'], 'approved')).toBe(false);
  expect(mayReadAdjustments(['SA'])).toBe(true);
  expect(mayReadAdjustments(['Finance'])).toBe(false);
});

test('a refund names where it goes, and an adjustment is against exactly one thing', () => {
  expect(needsDestination('refund')).toBe(true);
  expect(needsDestination('credit')).toBe(false);
  expect(againstOne({ payment: 'p' })).toBe(true);
  expect(againstOne({ invoice: 'i' })).toBe(true);
  expect(againstOne({ payment: 'p', invoice: 'i' })).toBe(false);
  expect(againstOne({})).toBe(false);
});

test('a slow or faulty answer means the result is unknown', () => {
  expect(resultUnknown(504)).toBe(true);
  expect(resultUnknown(0)).toBe(true);
  expect(resultUnknown(422)).toBe(false);
  expect(resultUnknown(undefined)).toBe(false);
});

import { maySettleBatch, mayDispute, needsExplanation } from './rules';

test('a batch with a difference must be explained; one without need not be', () => {
  expect(needsExplanation({ variance: -500 })).toBe(true);
  expect(needsExplanation({ variance: 250 })).toBe(true);
  expect(needsExplanation({ variance: 0 })).toBe(false);
});

test('Finance settles submitted or disputed batches, and disputes only a submitted one', () => {
  expect(maySettleBatch(['Finance'], 'submitted')).toBe(true);
  expect(maySettleBatch(['Finance'], 'disputed')).toBe(true);
  expect(maySettleBatch(['Finance'], 'settled')).toBe(false);
  expect(maySettleBatch(['CS'], 'submitted')).toBe(false);
  expect(mayDispute(['Finance'], 'disputed')).toBe(false);
});

import {
  duplicateDocument,
  mayApproveExpense,
  mayAddExpense,
  mayDisputeExpense,
  mayVoidExpense,
  provisionalExpense,
  scopeOk,
} from './rules';

test('a repeated document number warns, ignoring spaces and case', () => {
  const list = [{ id: 'a', document: 'INV 12' }, { id: 'b', document: 'X-9' }, { id: 'c' }];
  expect(duplicateDocument(list, 'inv12').map((e) => e.id)).toEqual(['a']);
  expect(duplicateDocument(list, 'inv12', 'a')).toEqual([]);
  expect(duplicateDocument(list, '   ')).toEqual([]);
});

test('a company cost cannot carry a job, and a job cost needs one', () => {
  expect(scopeOk('company', {})).toBe(true);
  expect(scopeOk('company', { job: 'j' })).toBe(false);
  expect(scopeOk('job', { job: 'j' })).toBe(true);
  expect(scopeOk('job', {})).toBe(false);
});

test('who may act on an expense, by its state', () => {
  expect(mayAddExpense(['Finance'])).toBe(true);
  expect(mayDisputeExpense(['Finance'], 'draft')).toBe(true);
  expect(mayDisputeExpense(['Finance'], 'approved')).toBe(false);
  expect(mayApproveExpense(['FinanceManager'], 'disputed')).toBe(true);
  expect(mayApproveExpense(['Finance'], 'draft')).toBe(false);
  expect(mayVoidExpense(['FinanceManager'], 'approved')).toBe(false);
  expect(provisionalExpense('draft')).toBe(true);
  expect(provisionalExpense('approved')).toBe(false);
});

import {
  byPartner,
  matchesFrom,
  mayApproveSettlement,
  mayCreateSettlement,
  maySettlePay,
  mayReverse,
} from './rules';

test('who may do what to a settlement, by its state', () => {
  expect(mayCreateSettlement(['Finance'])).toBe(true);
  expect(mayApproveSettlement(['FinanceManager'], 'pending')).toBe(true);
  expect(mayApproveSettlement(['Finance'], 'pending')).toBe(false);
  expect(maySettlePay(['Finance'], 'approved')).toBe(true);
  expect(maySettlePay(['Finance'], 'pending')).toBe(false);
  expect(mayReverse(['FinanceManager'], 'paid')).toBe(true);
  expect(mayReverse(['FinanceManager'], 'approved')).toBe(false);
});

test('settlements are grouped by partner, with no totals', () => {
  const g = byPartner([
    { provider: 'p', payee: 'Delta' },
    { provider: 'p', payee: 'Delta' },
    { payee: 'Cash vendor' },
  ]);
  expect(g.map((x) => [x.name, x.rows.length])).toEqual([
    ['Delta', 2],
    ['Cash vendor', 1],
  ]);
});

test('only expenses with a part amount are matched; the same expense can be matched again in another settlement', () => {
  expect(matchesFrom({ a: 50_000, b: null, c: 0 })).toEqual([{ expense: 'a', amount: 50_000 }]);
  expect(matchesFrom({ a: 70_000 })).toEqual([{ expense: 'a', amount: 70_000 }]);
});
