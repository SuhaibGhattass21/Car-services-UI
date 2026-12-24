import { formatMoney, parseMoney } from './money';
import { formatAge, formatDateTime } from './time';

test('money: minor units in, Latin digits out in both languages', () => {
  expect(formatMoney(125050, 'en')).toMatch(/1,250\.50/);
  expect(formatMoney(125050, 'ar')).toMatch(/1,250\.50/);
});

test.each([
  ['1,250.5', 125050],
  ['0.05', 5],
  ['12.345', null],
  ['-3', null],
  ['', null],
])('parseMoney(%s) = %s', (text, minor) => expect(parseMoney(text)).toBe(minor));

test('time: UTC instants render in Cairo, across the DST change', () => {
  expect(formatDateTime('2026-01-15T10:00:00Z', 'en')).toContain('12:00');
  expect(formatDateTime('2026-07-15T10:00:00Z', 'en')).toContain('13:00');
});

test('age', () => {
  const now = Date.parse('2026-01-01T12:00:00Z');
  expect(formatAge('2026-01-01T11:56:00Z', now, 'en')).toMatch(/4 min/);
  expect(formatAge('2026-01-01T09:00:00Z', now, 'en')).toMatch(/3 hr/);
});
