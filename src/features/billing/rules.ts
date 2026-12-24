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
