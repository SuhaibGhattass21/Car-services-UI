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
