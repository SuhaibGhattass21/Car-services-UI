import {
  currentCars,
  isId,
  mayDeactivate,
  mayReadContact,
  mayRegister,
  openJobs,
  openRequests,
} from './rules';

test('only Customer Service registers, only the Super Admin deactivates, CS and Ops read the phone', () => {
  expect(mayRegister(['CS'])).toBe(true);
  expect(mayRegister(['Ops'])).toBe(false);
  expect(mayDeactivate(['SA'])).toBe(true);
  expect(mayDeactivate(['CS'])).toBe(false);
  expect(mayReadContact(['Ops'])).toBe(true);
  expect(mayReadContact(['Finance'])).toBe(false);
});

test('open work is what is not over', () => {
  expect(openRequests([{ state: 'review' }, { state: 'declined' }, { state: 'confirmed' }]).length).toBe(1);
  expect(openJobs([{ state: 'active' }, { state: 'closed' }, { state: 'terminated' }]).length).toBe(1);
});

test('a car is current until its ownership ends', () => {
  const now = new Date('2026-12-22T00:00:00Z').getTime();
  expect(
    currentCars([{ ends: null }, { ends: '2026-12-01T00:00:00Z' }, { ends: '2027-01-01T00:00:00Z' }], now),
  ).toHaveLength(2);
});

test('an id is a uuid', () => {
  expect(isId('00000000-0000-4000-8000-000000000001')).toBe(true);
  expect(isId('abc')).toBe(false);
});
