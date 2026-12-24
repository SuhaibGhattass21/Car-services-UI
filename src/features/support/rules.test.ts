import { mayAssess, mayClose, mayOpen, mayResolve, queueOrder } from './rules';

test('callbacks come first, then oldest first, and closed cases last', () => {
  const rows = [
    { id: 'a', kind: 'complaint', state: 'open', opened: '2026-12-01' },
    { id: 'b', kind: 'callback', state: 'open', opened: '2026-12-10' },
    { id: 'c', kind: 'complaint', state: 'closed', opened: '2026-11-01' },
    { id: 'd', kind: 'dispute', state: 'review', opened: '2026-11-20' },
  ];
  expect(queueOrder(rows).map((r) => r.id)).toEqual(['b', 'd', 'a', 'c']);
});

test('closing needs a resolution first', () => {
  expect(mayClose(['CS'], { state: 'review' })).toBe(false);
  expect(mayClose(['CS'], { state: 'resolved' })).toBe(false);
  expect(mayClose(['CS'], { state: 'resolved', resolution: 'Re-checked, fixed' })).toBe(true);
  expect(mayClose(['Finance'], { state: 'resolved', resolution: 'x' })).toBe(false);
});

test('who may assess, resolve and open a case', () => {
  expect(mayAssess(['Ops'], 'open')).toBe(true);
  expect(mayAssess(['Ops'], 'resolved')).toBe(false);
  expect(mayResolve(['Manager'], 'review')).toBe(true);
  expect(mayResolve(['Ops'], 'review')).toBe(false);
  expect(mayOpen(['Finance'])).toBe(true);
  expect(mayOpen(['Manager'])).toBe(false);
});
