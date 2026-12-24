import { changesOf, isHidden, mayRead, show } from './rules';

test('only the fields that changed are listed', () => {
  const rows = changesOf({ a: 1, b: 2, c: { d: 3 } }, { a: 1, b: 5, c: { d: 4 } });
  expect(rows.map((r) => r.path)).toEqual(['b', 'c.d']);
  expect(rows[0]).toMatchObject({ before: 2, now: 5, hidden: false });
});

test('a key present on one side only counts as a change; missing sides read as empty', () => {
  expect(changesOf(undefined, { a: 1 }).map((r) => r.path)).toEqual(['a']);
  expect(changesOf({ a: 1 }, null).map((r) => r.path)).toEqual(['a']);
});

test('values the server hid stay hidden and are marked', () => {
  expect(isHidden('[redacted]')).toBe(true);
  expect(isHidden('***')).toBe(true);
  expect(isHidden('••••')).toBe(true);
  expect(isHidden('Karim')).toBe(false);
  const row = changesOf({ phone: '[redacted]' }, { phone: '[redacted]', name: 'x' }).find(
    (r) => r.path === 'phone',
  );
  expect(row).toBeUndefined();
  expect(changesOf({ phone: '[redacted]' }, { phone: '***' })[0]!.hidden).toBe(true);
});

test('values are written plainly, and only the Super Admin reads', () => {
  expect(show('x')).toBe('x');
  expect(show({ a: 1 })).toBe('{"a":1}');
  expect(show(undefined)).toBe('');
  expect(mayRead(['SA'])).toBe(true);
  expect(mayRead(['Manager'])).toBe(false);
});
