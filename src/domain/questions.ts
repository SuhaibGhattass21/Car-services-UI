// Which questions of a template show for a set of answers, and what is still missing. Pure.

export type Kind = 'text' | 'number' | 'choice' | 'boolean' | 'photo' | 'date' | 'location';
export type Status = 'answered' | 'unknown' | 'na';

/** The typed shapes of `answer.value` (contract: Typed JSON). */
export type Value =
  | { value: string | number | boolean }
  | { code: string }
  | { lat: number; lon: number; address?: string }
  | { asset_ids: string[] };

export interface Question {
  id: string;
  position: number;
  kind: Kind;
  required: boolean;
  critical: boolean;
  condition?: unknown;
}
export interface Answer {
  status: Status;
  value?: Value;
}
export type Draft = Record<string, Answer | undefined>;

/** What `POST /forms` takes for one question. `unknown` and `na` carry no value. */
export interface Sent {
  question: string;
  status: Status;
  value?: Value;
}

/** The comparable part of an answer: the code of a choice, otherwise the plain value. */
function plain(answer: Answer | undefined): unknown {
  const v = answer?.value as Record<string, unknown> | undefined;
  return v && ('code' in v ? v.code : v.value);
}

/**
 * G-14: the operators the contract does not list are unknown. Support `eq`, `ne` and `in`. Anything else, and
 * any condition we cannot read, means "show the question": hiding a question wrongly loses an answer.
 */
export function conditionHolds(condition: unknown, answers: Draft): boolean {
  if (condition === null || typeof condition !== 'object') return true;
  const { question, op, value } = condition as { question?: unknown; op?: unknown; value?: unknown };
  if (typeof question !== 'string' || (op !== 'eq' && op !== 'ne' && op !== 'in')) return true;
  const given = answers[question];
  if (given?.status !== 'answered') return false; // the question it depends on has no answer yet
  const have = plain(given);
  if (op === 'eq') return have === value;
  if (op === 'ne') return have !== value;
  return Array.isArray(value) && value.includes(have);
}

/** In template order. A question whose condition does not hold is not shown, so it is not asked and not sent. */
export function visibleQuestions<Q extends Question>(questions: Q[], answers: Draft): Q[] {
  const ordered = [...questions].sort((a, b) => a.position - b.position);
  // A condition points only at an earlier question, so one pass in order settles every dependency.
  const shown: Q[] = [];
  const seen: Draft = {};
  for (const q of ordered) {
    if (!conditionHolds(q.condition, seen)) continue;
    shown.push(q);
    seen[q.id] = answers[q.id];
  }
  return shown;
}

const isEmpty = (v: Value | undefined) => {
  if (!v) return true;
  if ('value' in v) return v.value === '' || v.value === undefined;
  if ('code' in v) return v.code === '';
  if ('asset_ids' in v) return v.asset_ids.length === 0;
  return Number.isNaN(v.lat) || Number.isNaN(v.lon);
};

const resolved = (a: Answer | undefined) => !!a && (a.status !== 'answered' || !isEmpty(a.value));

/** Required questions that are shown and still have neither an answer nor "unknown" or "not applicable". */
export function missingRequired<Q extends Question>(questions: Q[], answers: Draft): Q[] {
  return visibleQuestions(questions, answers).filter((q) => q.required && !resolved(answers[q.id]));
}

/** The payload: shown questions only, answered ones with their value, the rest with no value. */
export function toSent(questions: Question[], answers: Draft): Sent[] {
  return visibleQuestions(questions, answers).flatMap((q) => {
    const a = answers[q.id];
    if (!a || !resolved(a)) return [];
    return [
      a.status === 'answered'
        ? { question: q.id, status: a.status, value: a.value }
        : { question: q.id, status: a.status },
    ];
  });
}

export type ConditionIssue = 'unreadable' | 'missing' | 'self' | 'down';

/**
 * A condition may point only at an earlier question of the same template, so it can never point down, at itself,
 * or form a loop. Returns what is wrong, or null when the condition is fine (or there is none).
 */
export function conditionIssue(
  question: Pick<Question, 'id' | 'position' | 'condition'>,
  all: Pick<Question, 'id' | 'position'>[],
): ConditionIssue | null {
  const c = question.condition;
  if (c === undefined || c === null) return null;
  const target = (c as { question?: unknown }).question;
  if (typeof c !== 'object' || typeof target !== 'string') return 'unreadable';
  if (target === question.id) return 'self';
  const found = all.find((q) => q.id === target);
  if (!found) return 'missing';
  return found.position < question.position ? null : 'down';
}
