import { safeNext, signInUrl } from './redirect';

test('only paths on this site are followed', () => {
  expect(safeNext('/requests?state=review')).toBe('/requests?state=review');
  expect(safeNext('//evil.example')).toBe('/');
  expect(safeNext('/\\evil.example')).toBe('/');
  expect(safeNext('https://evil.example')).toBe('/');
  expect(safeNext('javascript:alert(1)')).toBe('/');
  expect(safeNext('/ok\r\nLocation: x')).toBe('/');
  expect(safeNext(null)).toBe('/');
  expect(safeNext('', '/work')).toBe('/work');
});

test('the sign-in address carries where to come back to', () => {
  expect(signInUrl('/jobs/1?tab=a')).toBe('/sign-in?next=%2Fjobs%2F1%3Ftab%3Da');
  expect(signInUrl('//evil.example')).toBe('/sign-in?next=%2F');
});
