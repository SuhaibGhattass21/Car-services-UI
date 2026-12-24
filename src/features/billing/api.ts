import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Payment = RecordOf<'payment'>;
export const paymentKeys = { all: ['payments'] as const };

export const paymentsQuery = (state?: Payment['state']) =>
  queryOptions({
    queryKey: [...paymentKeys.all, 'list', state ?? null] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/payments', { params: { query: { state, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });

export interface NewPayment {
  request: string;
  method: 'cash' | 'instapay';
  amount: number;
  payer: string;
  transaction_ref?: string;
  proof?: string;
  received: string;
}
export const useRecordPayment = () =>
  useCommand(
    (body: NewPayment, headers) => unwrap(api.POST('/payments', { params: { header: headers }, body })),
    {
      refresh: [paymentKeys.all, ['requests']],
    },
  );

export const useVerifyPayment = (p: Pick<Payment, 'id' | 'version'>) =>
  useCommand(
    (body: { decision: 'verify' | 'reject'; reason?: string }, headers) =>
      unwrap(
        api.POST('/payments/{id}/verify', {
          params: { path: { id: p.id }, header: { ...headers, ...ifMatch(p.version) } },
          body,
        }),
      ),
    { refresh: [paymentKeys.all, ['requests']] },
  );
