import { answeredCount, hasPlace } from './rules';

test('an address or a full pin is enough, half a pin is not', () => {
  expect(hasPlace({ address: 'Corniche, Smouha', lat: '', lon: '' })).toBe(true);
  expect(hasPlace({ address: '', lat: '31.2', lon: '29.9' })).toBe(true);
  expect(hasPlace({ address: '  ', lat: '31.2', lon: '' })).toBe(false);
  expect(hasPlace({ address: '', lat: 'x', lon: '29.9' })).toBe(false);
  expect(hasPlace({ address: '', lat: '', lon: '' })).toBe(false);
});

test('unknown and not applicable count as answers', () => {
  expect(answeredCount({ starts: 'yes', smoke: 'unknown', leak: 'na' })).toBe(3);
  expect(answeredCount({})).toBe(0);
});
