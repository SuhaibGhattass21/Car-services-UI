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
