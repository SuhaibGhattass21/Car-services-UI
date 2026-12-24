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
