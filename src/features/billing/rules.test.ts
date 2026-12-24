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
