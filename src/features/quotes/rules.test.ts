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
