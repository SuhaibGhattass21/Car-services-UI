import type { Lookup } from './api';
import { familiesOf, hasBothLabels, tree } from './rules';

const o = (id: string, family: string, code: string, parent?: string): Lookup => ({
  id,
  version: 1,
  created_at: '',
  updated_at: '',
  family,
  code,
  parent,
  label_en: code,
  label_ar: code,
  active: true,
});

test('both languages are needed', () => {
  expect(hasBothLabels({ label_en: 'Kia', label_ar: 'كيا' })).toBe(true);
  expect(hasBothLabels({ label_en: 'Kia', label_ar: '  ' })).toBe(false);
  expect(hasBothLabels({ label_en: '', label_ar: 'كيا' })).toBe(false);
});

test('families are counted and sorted', () => {
  expect(familiesOf([o('1', 'model', 'a'), o('2', 'make', 'b'), o('3', 'model', 'c')])).toEqual([
    { family: 'make', count: 1 },
    { family: 'model', count: 2 },
  ]);
});

test('children sit under their parent, deeper by one', () => {
  const list = [
    o('3', 'model', 'cerato', '1'),
    o('1', 'make', 'kia'),
    o('2', 'make', 'bmw'),
    o('4', 'model', 'x', '9'),
  ];
  expect(tree(list).map((n) => [n.option.code, n.depth])).toEqual([
    ['bmw', 0],
    ['kia', 0],
    ['cerato', 1],
    ['x', 0],
  ]);
});

import { parseRules } from './rules';

test('workflow rules must be JSON with steps whose predecessors exist', () => {
  expect(parseRules('{').ok).toBe(false);
  expect(parseRules('[]')).toMatchObject({ ok: true, steps: [] });
  expect(
    parseRules('{"steps":[{"code":"a"},{"code":"b","predecessors":["a"],"department":"Ops"}]}'),
  ).toMatchObject({
    ok: true,
    steps: [
      { code: 'a', predecessors: [] },
      { code: 'b', predecessors: ['a'], department: 'Ops' },
    ],
  });
  expect(parseRules('{"steps":[{"code":"b","predecessors":["a"]}]}')).toEqual({
    ok: false,
    error: 'unknown_step',
  });
  expect(parseRules('{"steps":[{"code":"a"},{"code":"a"}]}')).toEqual({ ok: false, error: 'duplicate' });
  expect(parseRules('{"steps":[{"x":1}]}')).toEqual({ ok: false, error: 'shape' });
  expect(parseRules('3')).toEqual({ ok: false, error: 'shape' });
});

import { diffValues } from './rules';

test('a comparison lists every changed, added and removed value', () => {
  const before = { fixed_minor: 10000, rate: '0.1', nested: { a: 1, b: 2 }, gone: true };
  const now = { fixed_minor: 12000, rate: '0.1', nested: { a: 1, b: 3 }, added: ['x'] };
  expect(diffValues(before, now)).toEqual([
    { path: 'added', before: undefined, now: ['x'] },
    { path: 'fixed_minor', before: 10000, now: 12000 },
    { path: 'gone', before: true, now: undefined },
    { path: 'nested.b', before: 2, now: 3 },
  ]);
  expect(diffValues({ a: 1 }, { a: 1 })).toEqual([]);
});

import { isReady, readiness } from './rules';

test('a service is ready only when every link is published or approved and a vehicle is eligible', () => {
  const links = { workflow: 'w', intake: 'i', qc: 'q', pricing: 'p' };
  const tpl = [
    { id: 'w', state: 'published' },
    { id: 'i', state: 'published' },
    { id: 'q', state: 'draft' },
  ];
  const pol = [{ id: 'p', state: 'approved' }];
  const before = readiness(links, tpl, pol, 0);
  expect(before.filter((r) => !r.ok).map((r) => r.gap)).toEqual(['qc', 'eligibility']);
  expect(isReady(before)).toBe(false);
  expect(
    isReady(
      readiness(
        links,
        tpl.map((t) => ({ ...t, state: 'published' })),
        pol,
        2,
      ),
    ),
  ).toBe(true);
});

test('the diagnosis form is optional, pricing is not', () => {
  const r = readiness({ workflow: 'w', intake: 'w', qc: 'w' }, [{ id: 'w', state: 'published' }], [], 1);
  expect(r.find((x) => x.gap === 'diagnosis')!.ok).toBe(true);
  expect(r.find((x) => x.gap === 'pricing')!.ok).toBe(false);
});
