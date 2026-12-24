import { canMove } from '@/domain/states';
import type { Task } from './api';

type S = Pick<Task, 'state'>;

/** What the state machine allows. The server decides; these only hide actions that cannot succeed. */
export const canApprove = (t: S) => canMove('task', t.state, 'approved');
export const canReturn = (t: S) => canMove('task', t.state, 'returned');
export const canReassign = (t: S) => t.state === 'queued' || t.state === 'claimed' || t.state === 'returned';
export const canCancelTask = (t: S) => canMove('task', t.state, 'cancelled');
/** A parallel step is for work that is still ahead of its dependencies, not for finished work. */
export const canParallel = (t: S) => t.state === 'queued' || t.state === 'claimed';

/** Submitted work first, then everything else by how long it has waited (oldest first). */
export const byUrgency = (a: Pick<Task, 'state' | 'created_at'>, b: Pick<Task, 'state' | 'created_at'>) =>
  Number(b.state === 'submitted') - Number(a.state === 'submitted') ||
  a.created_at.localeCompare(b.created_at);
