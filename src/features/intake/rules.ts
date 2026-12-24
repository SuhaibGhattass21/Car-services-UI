export type Answer = 'yes' | 'no' | 'unknown' | 'na';
export const riskQuestions = ['starts', 'smoke', 'leak', 'hot', 'fuel_smell', 'road_hazard'] as const;
export type RiskKey = (typeof riskQuestions)[number];
export const answerKeys: Record<string, Answer> = { y: 'yes', n: 'no', u: 'unknown', a: 'na' };

/** A call needs an address, or a complete pin (both latitude and longitude). Photos are never required. */
export function hasPlace(p: { address: string; lat: string; lon: string }) {
  const num = (s: string) => s.trim() !== '' && Number.isFinite(Number(s));
  return p.address.trim() !== '' || (num(p.lat) && num(p.lon));
}

/** How many of the six risk questions have any answer. "Unknown" and "not applicable" count: they are answers. */
export const answeredCount = (answers: Partial<Record<RiskKey, Answer>>) =>
  riskQuestions.filter((q) => answers[q]).length;

export type Owner = 'Ops' | 'Finance' | 'Customer' | 'Nobody';
export interface Step {
  /** Key of the sentence under `intake.requests.step`. */
  key: 'review' | 'fees' | 'deposit' | 'job' | 'closed';
  owner: Owner;
}

/**
 * What a request waits for, from its state alone (the server decides states). Each state has one next step and one
 * owner; whether it is the viewer's own step depends on their roles.
 */
export const stepFor = (state: string): Step => {
  switch (state) {
    case 'submitted':
    case 'review':
      return { key: 'review', owner: 'Ops' };
    case 'fees':
      return { key: 'fees', owner: 'Customer' };
    case 'held':
      return { key: 'deposit', owner: 'Finance' };
    case 'confirmed':
      return { key: 'job', owner: 'Nobody' };
    default:
      return { key: 'closed', owner: 'Nobody' };
  }
};

export const isMine = (step: Step, roles: string[]) =>
  step.owner !== 'Customer' && step.owner !== 'Nobody' && roles.includes(step.owner);

/** `code` or `code:department`, the form the server uses for blockers (backend-questions Q3). */
export const blockerOf = (entry: string) => {
  const at = entry.indexOf(':');
  return at < 0
    ? { code: entry, department: undefined }
    : { code: entry.slice(0, at), department: entry.slice(at + 1) };
};

import { canMove } from '@/domain/states';

export type ReviewAction = 'classify' | 'phone_check' | 'decide' | null;

/**
 * The one step the page offers as its primary action, in order: classify (CS), record the phone check (Ops), then
 * accept or decline (Ops). A required phone check that has no outcome yet blocks acceptance (R-02).
 */
export function reviewAction(
  state: string,
  roles: string[],
  verification: 'unassessed' | 'required' | 'complete' | 'unneeded' | undefined,
  classified: boolean,
): ReviewAction {
  if (state !== 'submitted' && state !== 'review') return null;
  if (roles.includes('CS') && !roles.includes('Ops') && !classified) return 'classify';
  if (!roles.includes('Ops')) return null;
  if (!verification || verification === 'unassessed' || verification === 'required') return 'phone_check';
  return 'decide';
}

/** Cancel exists only while the request can still move to cancelled: before dispatch or pickup. */
export const canCancelRequest = (state: string) => canMove('request', state as 'submitted', 'cancelled');

import { utcToCairo } from '@/shared/lib/time';

/** The visit's own time: confirmed if there is one, otherwise what was asked for. */
export const visitTime = (a: { confirmed?: string | null; requested: string }) => a.confirmed ?? a.requested;

/** Cairo day and hour of an instant, so the day list stays right across the clock change (Egypt moves its clocks). */
export function cairoSlot(iso: string) {
  const local = utcToCairo(iso); // YYYY-MM-DDTHH:mm
  return { day: local.slice(0, 10), hour: Number(local.slice(11, 13)), time: local.slice(11, 16) };
}

/** Visits of one day, grouped by hour, earliest first. */
export function dayList<A extends { confirmed?: string | null; requested: string }>(
  visits: A[],
  day: string,
) {
  const hours = new Map<number, A[]>();
  for (const v of visits) {
    const s = cairoSlot(visitTime(v));
    if (s.day === day) hours.set(s.hour, [...(hours.get(s.hour) ?? []), v]);
  }
  return [...hours.entries()]
    .sort(([a], [b]) => a - b)
    .map(([hour, items]) => ({
      hour,
      items: items.sort((x, y) => visitTime(x).localeCompare(visitTime(y))),
    }));
}
