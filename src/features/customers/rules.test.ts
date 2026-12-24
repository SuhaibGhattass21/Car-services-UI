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

import { historyOf, mayRegisterVehicle, mayTransfer, mayWriteNotes, plateAsTyped } from './rules';

test('CS registers a car, the Super Admin transfers it, Technical writes its notes', () => {
  expect(mayRegisterVehicle(['CS'])).toBe(true);
  expect(mayTransfer(['SA'])).toBe(true);
  expect(mayTransfer(['CS'])).toBe(false);
  expect(mayWriteNotes(['Technical'])).toBe(true);
  expect(mayWriteNotes(['CS'])).toBe(false);
});

test('a plate keeps what was typed, with its spaces tidied', () => {
  expect(plateAsTyped('  س  ط  ع   4821 ')).toBe('س ط ع 4821');
});

test('the history lists the newest ownership first', () => {
  expect(
    historyOf([
      { starts: '2025-01-01', id: 'a' },
      { starts: '2026-06-01', id: 'b' },
    ]).map((o) => o.id),
  ).toEqual(['b', 'a']);
});
