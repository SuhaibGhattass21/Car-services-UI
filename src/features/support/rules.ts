/** Callbacks come first, then the rest by when they were opened, oldest first. Closed cases go last. */
export function queueOrder<C extends { kind: string; state: string; opened: string }>(cases: C[]) {
  const rank = (c: C) => (c.state === 'closed' ? 2 : c.kind === 'callback' ? 0 : 1);
  return [...cases].sort((a, b) => rank(a) - rank(b) || a.opened.localeCompare(b.opened));
}

export const mayOpen = (roles: string[]) => ['CS', 'Ops', 'Finance'].some((r) => roles.includes(r));
export const mayAssess = (roles: string[], state: string) =>
  ['CS', 'Ops'].some((r) => roles.includes(r)) && ['open', 'review'].includes(state);
export const mayResolve = (roles: string[], state: string) =>
  ['CS', 'Manager', 'Finance'].some((r) => roles.includes(r)) && state === 'review';
/** Closing needs a resolution first, and a record of what the customer was told. */
export const mayClose = (roles: string[], c: { state: string; resolution?: string | null }) =>
  ['CS', 'Manager'].some((r) => roles.includes(r)) && c.state === 'resolved' && !!c.resolution;

export const kinds = [
  'complaint',
  'incident',
  'deletion',
  'ownership',
  'dispute',
  'callback',
  'warranty',
  'other',
] as const;
export const CALLBACK_DAYS = 14;

export const mayRecordWarranty = (roles: string[]) => roles.includes('CS') || roles.includes('Technical');
export const mayOpenClaim = (roles: string[]) => roles.includes('CS');
export const mayDecideClaim = (roles: string[]) => roles.includes('Manager');
/** A claim is reviewed first, then decided. A decided claim is final. */
export const claimStep = (c: {
  decision: string;
  reviewer?: string | null;
  eligibility?: string | null;
}): 'review' | 'decide' | 'done' =>
  c.decision !== 'pending' ? 'done' : c.reviewer || c.eligibility ? 'decide' : 'review';
/** The terms as recorded, untouched. Empty or whitespace-only terms count as none. */
export const termsOf = (w: { terms?: string | null } | undefined | null) =>
  w?.terms?.trim() ? w.terms : null;
