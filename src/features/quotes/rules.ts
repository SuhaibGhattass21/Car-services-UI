import type { Quotation } from './api';

/** Only these roles may load the full quotation, which carries the cost basis and the company fee. */
export const mayReadFull = (roles: string[]) => roles.includes('Finance');

/** What the customer-facing figures are, kept apart from the Finance-only ones. Nothing is added up here (R-01). */
export const customerFields = [
  'kind',
  'ref',
  'revision',
  'currency',
  'discount',
  'total',
  'deposit',
  'expires',
  'issued',
  'terms',
  'state',
] as const;
export const financeOnlyFields = ['cost_basis', 'company_fee', 'fixed', 'rate', 'minimum'] as const;

/** A draft has no figures of its own until the server has saved and priced it. */
export const hasServerTotals = (q: Pick<Quotation, 'state' | 'total'>) =>
  q.total !== undefined && q.total !== null;

/** A line is complete when every typed figure is present (zero is a figure) and it has a description, unit and quantity. */
export interface LineDraft {
  work: string;
  kind: string;
  description: string;
  qty: string;
  unit: string;
  cost: number | null;
  selling: number | null;
  discount: number | null;
  fee: number | null;
}
export const lineComplete = (l: LineDraft) =>
  !!l.work &&
  !!l.kind &&
  !!l.description.trim() &&
  /^\d+(\.\d+)?$/.test(l.qty) &&
  Number(l.qty) > 0 &&
  !!l.unit.trim() &&
  [l.cost, l.selling, l.discount, l.fee].every((x) => x !== null);

import { diffValues } from '@/shared/lib/diff';
import type { Revision } from './api';

/** Newest first. A revision older than the newest that was not accepted is "replaced": grey, and it says so. */
export const orderRevisions = (list: Revision[]) => [...list].sort((a, b) => b.revision - a.revision);
export const isReplaced = (r: Revision, all: Revision[]) =>
  r.state !== 'accepted' && r.revision < Math.max(...all.map((x) => x.revision));

/** What differs between two revisions, from the fields a revision list carries (no cost, no margin: R-11). */
export const revisionChanges = (a: Revision, b: Revision) =>
  diffValues(
    { kind: a.kind, state: a.state, expires: a.expires },
    { kind: b.kind, state: b.state, expires: b.expires },
  );

export type RevisionAction = 'submit' | 'review' | 'publish' | 'invalidate' | 'expire';
/** The steps a role may take on a revision in its state. The server checks everything again. */
export function actionsFor(state: Revision['state'], roles: string[]): RevisionAction[] {
  const has = (...r: string[]) => r.some((x) => roles.includes(x));
  const out: RevisionAction[] = [];
  if (state === 'draft' && has('Technical', 'Finance')) out.push('submit');
  if (state === 'review' && has('Finance')) out.push('review');
  if (state === 'approved' && has('Ops')) out.push('publish');
  if (state === 'published' && has('Ops', 'Technical', 'Finance', 'Proc')) out.push('invalidate');
  if (state === 'published' && has('Ops')) out.push('expire');
  return out;
}
