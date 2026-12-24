import {
  conditionHolds,
  type Draft,
  missingRequired,
  type Question,
  toSent,
  visibleQuestions,
} from './questions';

const q = (id: string, position: number, over: Partial<Question> = {}): Question => ({
  id,
  position,
  kind: 'text',
  required: false,
  critical: false,
  ...over,
});
const yes: Draft = { a: { status: 'answered', value: { value: true } } };

test('a question shows only when its condition holds, in template order', () => {
  const list = [
    q('b', 2, { condition: { question: 'a', op: 'eq', value: true } }),
    q('a', 1, { kind: 'boolean' }),
  ];
  expect(visibleQuestions(list, {}).map((x) => x.id)).toEqual(['a']);
  expect(visibleQuestions(list, yes).map((x) => x.id)).toEqual(['a', 'b']);
  expect(
    visibleQuestions(list, { a: { status: 'answered', value: { value: false } } }).map((x) => x.id),
  ).toEqual(['a']);
});

test('eq, ne and in compare a choice by its code', () => {
  const pick: Draft = { a: { status: 'answered', value: { code: 'smoke' } } };
  expect(conditionHolds({ question: 'a', op: 'eq', value: 'smoke' }, pick)).toBe(true);
  expect(conditionHolds({ question: 'a', op: 'ne', value: 'smoke' }, pick)).toBe(false);
  expect(conditionHolds({ question: 'a', op: 'in', value: ['leak', 'smoke'] }, pick)).toBe(true);
  expect(conditionHolds({ question: 'a', op: 'in', value: ['leak'] }, pick)).toBe(false);
});

test('a condition with an unknown operator, or one we cannot read, shows the question', () => {
  expect(conditionHolds({ question: 'a', op: 'gt', value: 3 }, {})).toBe(true);
  expect(conditionHolds({ question: 'a', op: 'matches', value: 'x' }, yes)).toBe(true);
  expect(conditionHolds('nonsense', {})).toBe(true);
  expect(conditionHolds({ op: 'eq' }, {})).toBe(true);
  expect(conditionHolds(undefined, {})).toBe(true);
});

test('a question that depends on an unanswered or unknown one waits', () => {
  const cond = { question: 'a', op: 'eq', value: true };
  expect(conditionHolds(cond, {})).toBe(false);
  expect(conditionHolds(cond, { a: { status: 'unknown' } })).toBe(false);
});

test('a hidden question is never sent, even if it was answered before it was hidden', () => {
  const list = [
    q('a', 1, { kind: 'boolean' }),
    q('b', 2, { condition: { question: 'a', op: 'eq', value: true } }),
  ];
  const draft: Draft = {
    a: { status: 'answered', value: { value: false } },
    b: { status: 'answered', value: { value: 'leftover' } },
  };
  expect(toSent(list, draft).map((s) => s.question)).toEqual(['a']);
});

test('answers go out in the shape of their kind; unknown and na carry no value', () => {
  const list = [
    q('t', 1),
    q('c', 2, { kind: 'choice' }),
    q('l', 3, { kind: 'location' }),
    q('p', 4, { kind: 'photo' }),
    q('u', 5),
  ];
  const draft: Draft = {
    t: { status: 'answered', value: { value: 'hello' } },
    c: { status: 'answered', value: { code: 'leak' } },
    l: { status: 'answered', value: { lat: 31.2, lon: 29.9, address: 'Corniche' } },
    p: { status: 'answered', value: { asset_ids: ['x1'] } },
    u: { status: 'unknown', value: { value: 'ignored' } },
  };
  expect(toSent(list, draft)).toEqual([
    { question: 't', status: 'answered', value: { value: 'hello' } },
    { question: 'c', status: 'answered', value: { code: 'leak' } },
    { question: 'l', status: 'answered', value: { lat: 31.2, lon: 29.9, address: 'Corniche' } },
    { question: 'p', status: 'answered', value: { asset_ids: ['x1'] } },
    { question: 'u', status: 'unknown' },
  ]);
});

test('a required shown question needs an answer, unknown or not applicable', () => {
  const list = [
    q('a', 1, { required: true }),
    q('b', 2, { required: true, condition: { question: 'a', op: 'eq', value: 'go' } }),
  ];
  expect(missingRequired(list, {}).map((x) => x.id)).toEqual(['a']);
  expect(missingRequired(list, { a: { status: 'answered', value: { value: '' } } }).map((x) => x.id)).toEqual(
    ['a'],
  );
  expect(missingRequired(list, { a: { status: 'na' } })).toEqual([]);
  expect(
    missingRequired(list, { a: { status: 'answered', value: { value: 'go' } } }).map((x) => x.id),
  ).toEqual(['b']);
});
