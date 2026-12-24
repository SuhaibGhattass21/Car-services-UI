import { type Row, allAnswered, canSend, rowComplete, summary, toChecks } from './rules';

const row = (over: Partial<Row> = {}): Row => ({
  criterion: 'c',
  critical: false,
  result: 'pass',
  note: '',
  corrective: '',
  ...over,
});

test('a fail without a note cannot be sent; pass and not applicable need none', () => {
  expect(rowComplete(row({ result: 'fail', note: '' }))).toBe(false);
  expect(rowComplete(row({ result: 'fail', note: ' ' }))).toBe(false);
  expect(rowComplete(row({ result: 'fail', note: 'Pads loose' }))).toBe(true);
  expect(rowComplete(row({ result: 'na' }))).toBe(true);
  expect(rowComplete(row({ result: undefined }))).toBe(false);
});

test('the whole checklist is sendable only when every row is answered and every fail explained', () => {
  expect(canSend([row(), row({ result: 'na' })])).toBe(true);
  expect(canSend([row(), row({ result: 'fail' })])).toBe(false);
  expect(canSend([row(), row({ result: undefined })])).toBe(false);
  expect(canSend([])).toBe(false);
  expect(allAnswered([row({ result: 'fail' })])).toBe(true);
});

test('the summary counts results and lists critical failures first', () => {
  const s = summary([
    row({ criterion: 'a', result: 'fail', note: 'x' }),
    row({ criterion: 'b', result: 'fail', critical: true, note: 'y' }),
    row(),
    row({ result: 'na' }),
  ]);
  expect([s.pass, s.fail, s.na]).toEqual([1, 2, 1]);
  expect(s.fails.map((f) => f.criterion)).toEqual(['b', 'a']);
  expect(s.criticalFailed).toBe(true);
});

test('the checks sent carry only what was written', () => {
  expect(toChecks([row({ note: ' Loose ', corrective: '', result: 'fail' })])).toEqual([
    { criterion: 'c', result: 'fail', critical: false, note: 'Loose' },
  ]);
});
