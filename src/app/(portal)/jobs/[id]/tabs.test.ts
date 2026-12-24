import { jobTabs, tabsFor } from './tabs';

const ids = (roles: string[]) => tabsFor(roles, { includeUnbuilt: true }).map((t) => t.id);

test('each role sees its own tabs', () => {
  expect(ids(['CS'])).toEqual(['overview', 'custody']);
  expect(ids(['Finance'])).toEqual(['overview', 'quotes', 'money']);
  expect(ids(['QC'])).toEqual(['overview', 'work']);
  expect(ids(['Ops'])).toEqual(['overview', 'work', 'quotes', 'parts', 'custody']);
  expect(ids(['Workshop'])).toEqual(['overview', 'work']);
});

test('only built tabs are shown, and the overview is always there', () => {
  expect(tabsFor(['Ops']).map((t) => t.id)).toEqual(['overview', 'work', 'quotes', 'custody']);
  expect(tabsFor(['Finance']).map((t) => t.id)).toEqual(['overview', 'quotes', 'money']);
  expect(jobTabs[0]!.roles).toBe('all');
});

test('every tab has a unique id and path', () => {
  expect(new Set(jobTabs.map((t) => t.id)).size).toBe(jobTabs.length);
  expect(new Set(jobTabs.map((t) => t.path)).size).toBe(jobTabs.length);
});
