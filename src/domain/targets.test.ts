import { targetRoute } from './targets';

test('a known record kind opens its own page', () => {
  expect(targetRoute('request', 'r1')).toBe('/requests/r1');
  expect(targetRoute('work_order', 'w1')).toBe('/work-orders/w1');
  expect(targetRoute('qc_report', 'q1')).toBe('/quality/q1');
  expect(targetRoute('invoice', 'i1')).toBe('/finance/invoices/i1');
});

test('an unknown kind has no route, so the plain task page is used', () => {
  expect(targetRoute('something_new', 'x')).toBeNull();
  expect(targetRoute('', 'x')).toBeNull();
});
