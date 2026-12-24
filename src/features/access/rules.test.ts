import type { GrantRule } from './api';
import { grantChange, groupByModule, moduleOf } from './rules';

test('an operation belongs to the module of its first path segment', () => {
  expect(moduleOf('POST /tasks/{id}/claim')).toBe('tasks');
  expect(moduleOf('GET /jobs')).toBe('jobs');
  expect(moduleOf('')).toBe('other');
});

const rule = (id: string, operation: string): GrantRule => ({
  id,
  version: 1,
  created_at: '',
  updated_at: '',
  role: 'r',
  operation,
  scope: 'own',
  active: true,
});

test('grants are grouped by module and sorted', () => {
  const g = groupByModule([
    rule('1', 'GET /tasks'),
    rule('2', 'GET /jobs'),
    rule('3', 'POST /tasks/{id}/claim'),
  ]);
  expect(g.map((x) => [x.module, x.items.map((i) => i.id)])).toEqual([
    ['jobs', ['2']],
    ['tasks', ['1', '3']],
  ]);
});

test('the change is exactly what was added and what was removed', () => {
  expect(grantChange(['a', 'b', 'c'], ['b', 'c', 'd'])).toEqual({ added: ['d'], removed: ['a'] });
  expect(grantChange(['a'], ['a'])).toEqual({ added: [], removed: [] });
});

import { activeAt } from './rules';

test('a period is active only between its start and end', () => {
  const p = { starts: '2026-12-01T00:00:00Z', ends: '2026-12-10T00:00:00Z' };
  expect(activeAt(p, Date.parse('2026-11-30T23:59:59Z'))).toBe(false);
  expect(activeAt(p, Date.parse('2026-12-05T00:00:00Z'))).toBe(true);
  expect(activeAt(p, Date.parse('2026-12-10T00:00:00Z'))).toBe(false);
  expect(activeAt({ starts: p.starts }, Date.parse('2030-01-01T00:00:00Z'))).toBe(true);
});
