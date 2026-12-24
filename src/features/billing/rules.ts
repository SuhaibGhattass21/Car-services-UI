import { diffValues } from '@/shared/lib/diff';
import type { Payment } from './api';

/** Other payments that quote the same transaction reference. Finance sees the warning and decides (R-18). */
export const duplicatesOf = (
  payment: Pick<Payment, 'id' | 'transaction_ref'>,
  all: Pick<Payment, 'id' | 'transaction_ref' | 'state'>[],
) =>
  payment.transaction_ref
    ? all.filter(
        (p) =>
          p.id !== payment.id &&
          p.transaction_ref?.trim().toLowerCase() === payment.transaction_ref!.trim().toLowerCase(),
      )
    : [];

/** InstaPay needs a reference and proof; cash needs neither (it is received by an authorised person). */
export const paymentComplete = (p: {
  method: 'cash' | 'instapay';
  transaction_ref?: string;
  proof?: string;
}) => p.method === 'cash' || (!!p.transaction_ref?.trim() && !!p.proof);

/** Which charges are already on an invoice that still stands (not replaced). They cannot be picked again. */
export function invoiced(
  lines: { invoice: string; quote_line?: string; component?: string }[],
  invoices: { id: string; state: string }[],
) {
  const live = new Set(invoices.filter((i) => i.state !== 'superseded').map((i) => i.id));
  const taken = new Set<string>();
  for (const l of lines)
    if (live.has(l.invoice)) [l.quote_line, l.component].forEach((id) => id && taken.add(id));
  return taken;
}

/** What differs between two versions of an invoice: totals and lines by description. Used to show a correction's effect. */
export function invoiceDifference(
  before: { discount: number; taxes: number; total: number; lines: { description: string; total: number }[] },
  now: { discount: number; taxes: number; total: number; lines: { description: string; total: number }[] },
) {
  const flat = (x: typeof before) => ({
    discount: x.discount,
    taxes: x.taxes,
    total: x.total,
    ...Object.fromEntries(x.lines.map((l) => [`line:${l.description}`, l.total])),
  });
  return diffValues(flat(before), flat(now));
}

/** Rows the person typed an amount on. Zero or empty means not allocated. The server decides whether the total fits. */
export const allocationsFrom = (
  amounts: Record<string, number | null>,
  kinds: Record<string, 'invoice_line' | 'component'>,
) =>
  Object.entries(amounts)
    .filter(([, v]) => v !== null && v > 0)
    .map(([id, v]) => ({ [kinds[id]!]: id, amount: v as number }));

/** Charges this payment already paid, so the screen can show them as used and not offer them twice.
 *  A reversed allocation frees its charge, and so does the opposite entry that reversed it. */
export function usedBy(
  allocations: { id?: string; invoice_line?: string; component?: string; reversed_by?: string }[],
) {
  const opposites = new Set(allocations.map((a) => a.reversed_by).filter(Boolean));
  return new Set(
    allocations
      .filter((a) => !a.reversed_by && !(a.id && opposites.has(a.id)))
      .flatMap((a) => [a.invoice_line, a.component].filter(Boolean) as string[]),
  );
}

export const mayRequestAdjustment = (roles: string[]) => roles.includes('Finance');
export const mayApplyAdjustment = (roles: string[], state: string) =>
  roles.includes('Finance') && state === 'approved';
export const mayReadAdjustments = (roles: string[]) =>
  roles.includes('FinanceManager') || roles.includes('SA');

/** A refund goes to the account the money came from. Credit and debit have no destination. */
export const needsDestination = (kind: string) => kind === 'refund';
/** An adjustment is against one thing: an invoice or a payment, never both and never neither. */
export const againstOne = (v: { payment?: string; invoice?: string }) => !!v.payment !== !!v.invoice;

/** A command whose answer never came in time or came as a server fault: its result is unknown, so no second try is offered. */
export const resultUnknown = (status: number | undefined) =>
  status === 0 || (status !== undefined && status >= 500);

/** The difference is the server's figure. A batch that has one must be explained before it is settled. */
export const needsExplanation = (batch: { variance: number }) => batch.variance !== 0;
export const maySettleBatch = (roles: string[], state: string) =>
  roles.includes('Finance') && ['submitted', 'disputed'].includes(state);
export const mayDispute = (roles: string[], state: string) =>
  roles.includes('Finance') && state === 'submitted';

/** A document number is compared without spaces or case, so "INV 12" and "inv12" are the same one. */
const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();
export const duplicateDocument = <E extends { id: string; document?: string | null }>(
  expenses: E[],
  document: string,
  except?: string,
) =>
  document.trim()
    ? expenses.filter((e) => e.id !== except && !!e.document && norm(e.document) === norm(document))
    : [];

export type CostScope = 'job' | 'company';
/** A company cost carries no job or purchase; a job cost needs a job. */
export const scopeOk = (scope: CostScope, v: { job?: string }) => (scope === 'company' ? !v.job : !!v.job);
export const mayApproveExpense = (roles: string[], state: string) =>
  roles.includes('FinanceManager') && ['draft', 'disputed'].includes(state);
export const mayVoidExpense = (roles: string[], state: string) =>
  roles.includes('FinanceManager') && ['draft', 'disputed'].includes(state);
export const mayDisputeExpense = (roles: string[], state: string) =>
  roles.includes('Finance') && state === 'draft';
export const mayAddExpense = (roles: string[]) => roles.includes('Finance');
/** A figure that can still change is provisional. */
export const provisionalExpense = (state: string) => state === 'draft' || state === 'disputed';

export const mayCreateSettlement = (roles: string[]) => roles.includes('Finance');
export const mayApproveSettlement = (roles: string[], state: string) =>
  roles.includes('FinanceManager') && state === 'pending';
export const maySettlePay = (roles: string[], state: string) =>
  roles.includes('Finance') && state === 'approved';
export const mayReverse = (roles: string[], state: string) =>
  roles.includes('FinanceManager') && state === 'paid';

/** Settlements grouped by partner for reading. No sums: the server owns every total (R-01). */
export function byPartner<S extends { provider?: string | null; payee: string }>(items: S[]) {
  const m = new Map<string, S[]>();
  for (const s of items)
    m.set(s.provider ?? `payee:${s.payee}`, [...(m.get(s.provider ?? `payee:${s.payee}`) ?? []), s]);
  return [...m].map(([key, rows]) => ({ key, name: rows[0]!.payee, rows }));
}

/** The matches to send: only expenses with a part amount typed. One expense may appear in many settlements. */
export const matchesFrom = (parts: Record<string, number | null>) =>
  Object.entries(parts)
    .filter(([, v]) => v !== null && v > 0)
    .map(([expense, amount]) => ({ expense, amount: amount as number }));
