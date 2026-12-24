import type { Approval } from './api';
import { agreed, decided, hasVoted, seatsFor } from './seats';

const on = { target_type: 'adjustment', target: 'a1', revision: 2, action: 'refund' };
const vote = (over: Partial<Approval>): Approval => ({
  id: crypto.randomUUID(),
  version: 1,
  created_at: '',
  updated_at: '',
  ...on,
  department: 'd',
  voter: 'm1',
  capacity: 'manager',
  decision: 'approve',
  voted_at: '2026-12-20T10:00:00Z',
  ...over,
});

test('two different people fill the two seats', () => {
  const seats = seatsFor(
    [vote({ voter: 'm1' }), vote({ voter: 's1', capacity: 'super', voted_at: '2026-12-20T11:00:00Z' })],
    on,
  );
  expect(seats.manager).toEqual({ vote: 'approved', by: 'm1' });
  expect(seats.superAdmin).toEqual({ vote: 'approved', by: 's1' });
  expect(decided(seats) && agreed(seats)).toBe(true);
  expect(hasVoted(seats, 'm1')).toBe(true);
  expect(hasVoted(seats, 'x')).toBe(false);
});

test('a new revision empties both seats', () => {
  const votes = [vote({ voter: 'm1' }), vote({ voter: 's1', capacity: 'super' })];
  const seats = seatsFor(votes, { ...on, revision: 3 });
  expect(seats).toEqual({ manager: { vote: 'empty' }, superAdmin: { vote: 'empty' } });
});

test('a department approver counts as the manager seat, and a rejection is not agreement', () => {
  const seats = seatsFor(
    [
      vote({ capacity: 'finance', voter: 'f1' }),
      vote({ capacity: 'super', voter: 's1', decision: 'reject' }),
    ],
    on,
  );
  expect(seats.manager.vote).toBe('approved');
  expect(seats.superAdmin.vote).toBe('rejected');
  expect(agreed(seats)).toBe(false);
});

test('votes on another record or action are ignored', () => {
  expect(seatsFor([vote({ target: 'other' }), vote({ action: 'void' })], on).manager.vote).toBe('empty');
});
