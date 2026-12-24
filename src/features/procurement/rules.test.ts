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
