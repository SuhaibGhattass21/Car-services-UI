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
  code: id,
  position,
  kind: 'text',
  required: false,
  critical: false,
  ...over,
});
const yes: Draft = { a: { status: 'answered', value: { value: true } } };

test('a question shows only when its condition holds, in template order', () => {
  const list = [
    q('b', 2, { condition: { question_code: 'a', operator: 'eq', values: ['true'] } }),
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
  expect(conditionHolds({ question_code: 'a', operator: 'eq', values: ['smoke'] }, pick)).toBe(true);
  expect(conditionHolds({ question_code: 'a', operator: 'ne', values: ['smoke'] }, pick)).toBe(false);
  expect(conditionHolds({ question_code: 'a', operator: 'in', values: ['leak', 'smoke'] }, pick)).toBe(true);
  expect(conditionHolds({ question_code: 'a', operator: 'in', values: ['leak'] }, pick)).toBe(false);
});

test('answered holds once the question has a value, whatever it is', () => {
  const cond = { question_code: 'a', operator: 'answered' };
  expect(conditionHolds(cond, yes)).toBe(true);
  expect(conditionHolds(cond, { a: { status: 'answered', value: { value: '' } } })).toBe(false);
  expect(conditionHolds(cond, {})).toBe(false);
});

test('a condition with an unknown operator, or one we cannot read, shows the question', () => {
  expect(conditionHolds({ question_code: 'a', operator: 'gt', values: ['3'] }, {})).toBe(true);
  expect(conditionHolds({ question_code: 'a', operator: 'matches', values: ['x'] }, yes)).toBe(true);
  expect(conditionHolds('nonsense', {})).toBe(true);
  expect(conditionHolds({ op: 'eq' }, {})).toBe(true);
  expect(conditionHolds(undefined, {})).toBe(true);
});

test('a question that depends on an unanswered or unknown one waits', () => {
  const cond = { question_code: 'a', operator: 'eq', values: ['true'] };
  expect(conditionHolds(cond, {})).toBe(false);
  expect(conditionHolds(cond, { a: { status: 'unknown' } })).toBe(false);
});

test('a hidden question is never sent, even if it was answered before it was hidden', () => {
  const list = [
    q('a', 1, { kind: 'boolean' }),
    q('b', 2, { condition: { question_code: 'a', operator: 'eq', values: ['true'] } }),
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
    q('b', 2, { required: true, condition: { question_code: 'a', operator: 'eq', values: ['go'] } }),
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

import { conditionIssue } from './questions';

describe('a condition only points up', () => {
  const all = [
    { code: 'a', position: 1 },
    { code: 'b', position: 2 },
    { code: 'c', position: 3 },
  ];
  const with_ = (code: string, position: number, condition: unknown) => ({ code, position, condition });
  test('an earlier question is fine, no condition is fine', () => {
    expect(
      conditionIssue(with_('c', 3, { question_code: 'a', operator: 'eq', values: ['1'] }), all),
    ).toBeNull();
    expect(conditionIssue(with_('c', 3, undefined), all)).toBeNull();
  });
  test('a later question, itself, a missing one or nonsense are refused', () => {
    expect(conditionIssue(with_('a', 1, { question_code: 'c', operator: 'eq', values: ['1'] }), all)).toBe(
      'down',
    );
    expect(conditionIssue(with_('b', 2, { question_code: 'b', operator: 'eq', values: ['1'] }), all)).toBe(
      'self',
    );
    expect(conditionIssue(with_('b', 2, { question_code: 'zzz', operator: 'eq', values: ['1'] }), all)).toBe(
      'missing',
    );
    expect(conditionIssue(with_('b', 2, 'nope'), all)).toBe('unreadable');
  });
  test('two questions pointing at each other cannot both be valid, so no loop is possible', () => {
    const issues = [with_('a', 1, { question_code: 'b' }), with_('b', 2, { question_code: 'a' })].map((q) =>
      conditionIssue(q, all),
    );
    expect(issues.filter(Boolean)).toHaveLength(1);
  });
});
