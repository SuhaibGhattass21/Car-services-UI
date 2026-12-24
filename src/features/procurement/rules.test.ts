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
