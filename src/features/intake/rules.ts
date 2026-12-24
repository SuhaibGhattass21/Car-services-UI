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
  const [code = '', department] = entry.split(':');
  return { code, department };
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
