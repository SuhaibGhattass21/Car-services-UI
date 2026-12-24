import { mayDo, nextStep, pickSpec, canCancel } from './rules';

test('authorise, start and complete come one at a time, in order', () => {
  expect(nextStep('pending')).toBe('authorize');
  expect(nextStep('authorized')).toBe('start');
  expect(nextStep('in_progress')).toBe('complete');
  expect(nextStep('completed')).toBeNull();
  expect(nextStep('cancelled')).toBeNull();
});

test('start cannot be reached from pending, and cancel stops at completion', () => {
  expect(nextStep('pending')).not.toBe('start');
  expect(canCancel('pending')).toBe(true);
  expect(canCancel('in_progress')).toBe(true);
  expect(canCancel('completed')).toBe(false);
});

test('each step is offered to the roles that take it', () => {
  expect(mayDo('authorize', ['Workshop'])).toBe(false);
  expect(mayDo('authorize', ['Ops'])).toBe(true);
  expect(mayDo('start', ['Workshop'])).toBe(true);
  expect(mayDo(null, ['Ops'])).toBe(false);
});

test('a specification line keeps only the fields a workshop may see, never a price', () => {
  const line = pickSpec({
    id: 'l1',
    description: 'Brake pads',
    qty: 2,
    unit: 'set',
    brand: 'Bosch',
    cost: 100,
    selling: 200,
    fee: 5,
    total: 205,
    discount: 0,
  });
  expect(line).toEqual({ id: 'l1', description: 'Brake pads', qty: 2, unit: 'set', brand: 'Bosch' });
  expect(
    Object.keys(line).some((k) => ['cost', 'selling', 'fee', 'total', 'discount', 'price'].includes(k)),
  ).toBe(false);
});
