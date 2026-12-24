import type { Approval } from './api';

export type SeatState = { vote: 'empty' | 'approved' | 'rejected'; by?: string };
export interface Seats {
  manager: SeatState;
  superAdmin: SeatState;
}

/** Super Admin holds one seat. Every other capacity (manager, acting, technical, finance, operations, qc) is the relevant manager's. */
const seatOf = (a: Pick<Approval, 'capacity'>) => (a.capacity === 'super' ? 'superAdmin' : 'manager');

/**
 * The two seats of one decision, from the votes on exactly this revision of this record and action.
 * A vote on any other revision is ignored: a new revision starts with both seats empty (R-05).
 */
export function seatsFor(
  votes: Approval[],
  on: { target_type: string; target: string; revision: number; action: string },
): Seats {
  const seats: Seats = { manager: { vote: 'empty' }, superAdmin: { vote: 'empty' } };
  const mine = votes
    .filter(
      (v) =>
        v.target_type === on.target_type &&
        v.target === on.target &&
        v.revision === on.revision &&
        v.action === on.action,
    )
    .sort((a, b) => a.voted_at.localeCompare(b.voted_at));
  for (const v of mine)
    seats[seatOf(v)] = { vote: v.decision === 'approve' ? 'approved' : 'rejected', by: v.voter };
  return seats;
}

export const hasVoted = (seats: Seats, voter: string) =>
  seats.manager.by === voter || seats.superAdmin.by === voter;
export const decided = (seats: Seats) => seats.manager.vote !== 'empty' && seats.superAdmin.vote !== 'empty';
export const agreed = (seats: Seats) =>
  seats.manager.vote === 'approved' && seats.superAdmin.vote === 'approved';
