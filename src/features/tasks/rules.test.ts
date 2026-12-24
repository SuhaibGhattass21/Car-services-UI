import { byUrgency, canApprove, canCancelTask, canParallel, canReassign, canReturn } from './rules';

test('approve and return only exist for submitted work', () => {
  expect(canApprove({ state: 'submitted' })).toBe(true);
  expect(canReturn({ state: 'submitted' })).toBe(true);
  expect(canApprove({ state: 'queued' })).toBe(false);
  expect(canReturn({ state: 'approved' })).toBe(false);
});

test('cancel and reassign follow the task states', () => {
  expect(canCancelTask({ state: 'queued' })).toBe(true);
  expect(canCancelTask({ state: 'approved' })).toBe(false);
  expect(canReassign({ state: 'claimed' })).toBe(true);
  expect(canReassign({ state: 'approved' })).toBe(false);
  expect(canParallel({ state: 'submitted' })).toBe(false);
});

test('submitted first, then the oldest waiting', () => {
  const list = [
    { id: 'a', state: 'queued' as const, created_at: '2026-12-02' },
    { id: 'b', state: 'submitted' as const, created_at: '2026-12-05' },
    { id: 'c', state: 'queued' as const, created_at: '2026-12-01' },
  ];
  expect([...list].sort(byUrgency).map((x) => x.id)).toEqual(['b', 'c', 'a']);
});
