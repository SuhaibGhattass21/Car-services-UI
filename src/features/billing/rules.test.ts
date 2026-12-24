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
