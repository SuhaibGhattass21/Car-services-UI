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

import { componentsOf, diagnosisAction, versionsOf } from './rules';

test('each state of a diagnosis has one step, for the role that takes it', () => {
  expect(diagnosisAction('draft', ['Technical'])).toBe('submit');
  expect(diagnosisAction('draft', ['Workshop'])).toBeNull();
  expect(diagnosisAction('submitted', ['Ops'])).toBe('decide');
  expect(diagnosisAction('submitted', ['Workshop'])).toBeNull();
  expect(diagnosisAction('returned', ['Workshop'])).toBe('revise');
  expect(diagnosisAction('validated', ['Technical'])).toBeNull();
  expect(diagnosisAction('reassigned', ['Technical'])).toBeNull();
});

test('versions are listed oldest first and components read as a list of strings', () => {
  expect(
    versionsOf([{ created_at: '2026-12-02' }, { created_at: '2026-12-01' }]).map((v) => v.created_at),
  ).toEqual(['2026-12-01', '2026-12-02']);
  expect(componentsOf({ components: ['pads', 3, 'disc'] })).toEqual(['pads', 'disc']);
  expect(componentsOf({ components: { a: 1 } })).toEqual([]);
});

import { mayReadFeedback, mayWriteFeedback } from './rules';

test('feedback is read by Operations Manager, Operations and Super Admin only, and written by Workshop and Technical', () => {
  for (const r of ['OpsManager', 'Ops', 'SA']) expect(mayReadFeedback([r])).toBe(true);
  for (const r of [
    'Workshop',
    'Technical',
    'CS',
    'Finance',
    'QC',
    'QCManager',
    'Manager',
    'Executive',
    'Proc',
  ])
    expect(mayReadFeedback([r])).toBe(false);
  for (const r of ['Workshop', 'Technical']) expect(mayWriteFeedback([r])).toBe(true);
  for (const r of ['Ops', 'OpsManager', 'SA', 'CS']) expect(mayWriteFeedback([r])).toBe(false);
});
