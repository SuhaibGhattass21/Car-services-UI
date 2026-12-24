import { machines } from '@/domain/states';
import { messages } from '.';

const keys = (o: object, path = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${path}${k}.`) : [`${path}${k}`]));

test('Arabic and English have exactly the same keys, none empty', () => {
  expect(keys(messages.ar).sort()).toEqual(keys(messages.en).sort());
  for (const locale of Object.values(messages)) expect(JSON.stringify(locale)).not.toContain('""');
});

test('every record state has a label', () => {
  const states = new Set(Object.values(machines).flatMap((m) => Object.keys(m)));
  expect(Object.keys(messages.en.states.any).sort()).toEqual([...states].sort());
});
