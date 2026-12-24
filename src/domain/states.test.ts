import contract from '../../contracts/openapi.json';
import { canMove, machines, toneOf } from './states';

type Schemas = Record<string, { properties?: Record<string, { enum?: string[] }> }>;
const schemas = contract.components.schemas as unknown as Schemas;
const fromContract = Object.entries(schemas).flatMap(([name, s]) => {
  const states = s.properties?.state?.enum;
  return name.startsWith('Record_') && states ? [[name.slice(7), states] as const] : [];
});

test('every contract record with a state has a machine, and nothing extra', () => {
  expect(Object.keys(machines).sort()).toEqual(fromContract.map(([n]) => n).sort());
});

test.each(fromContract)('%s: states match the contract and moves stay inside it', (name, states) => {
  const machine = machines[name as keyof typeof machines] as Record<string, readonly string[]>;
  expect(Object.keys(machine).sort()).toEqual([...states].sort());
  for (const [, ...next] of Object.values(machine)) for (const s of next) expect(states).toContain(s);
});

test('helpers', () => {
  expect(toneOf('request', 'held')).toBe('danger');
  expect(toneOf('request', 'cancelled')).toBe('danger');
  expect(canMove('quotation', 'approved', 'published')).toBe(true);
  expect(canMove('quotation', 'draft', 'published')).toBe(false);
});
