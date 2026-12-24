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
