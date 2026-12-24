import { merge, newest, type Reading } from './live';

const r = (over: Partial<Reading>): Reading => ({
  subject: 'u1',
  lat: 31.2,
  lon: 29.9,
  captured: '2026-12-20T10:00:00Z',
  status: 'live',
  ...over,
});

test('an older reading never moves a mark back', () => {
  const current = r({ captured: '2026-12-20T10:05:00Z', lat: 31.3 });
  const late = r({ captured: '2026-12-20T10:00:00Z', lat: 31.1 });
  expect(newest(current, late)).toBe(current);
  expect(newest(late, current)).toBe(current);
});

test('a reading with no capture time keeps the last position and takes the new status', () => {
  const kept = newest(r({}), { subject: 'u1', status: 'unavailable' });
  expect(kept).toMatchObject({
    lat: 31.2,
    lon: 29.9,
    captured: '2026-12-20T10:00:00Z',
    status: 'unavailable',
  });
  expect(newest(undefined, { subject: 'u1', status: 'unavailable' })).toEqual({
    subject: 'u1',
    status: 'unavailable',
  });
});

test('merging keeps the newest per subject across polls', () => {
  const first = merge(new Map(), [
    r({ subject: 'a', captured: '2026-12-20T10:10:00Z' }),
    r({ subject: 'b' }),
  ]);
  const second = merge(first, [
    r({ subject: 'a', captured: '2026-12-20T10:00:00Z', lat: 0 }),
    r({ subject: 'b', captured: '2026-12-20T10:20:00Z', lat: 5 }),
  ]);
  expect(second.get('a')!.captured).toBe('2026-12-20T10:10:00Z');
  expect(second.get('b')).toMatchObject({ captured: '2026-12-20T10:20:00Z', lat: 5 });
});
