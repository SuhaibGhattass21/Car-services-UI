import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

export type FeeOffer = RecordOf<'fee_offer'>;
export type FeeComponent = RecordOf<'fee_component'>;
export interface Charge {
  description: string;
  amount: number;
  service?: string;
}

export const feeKeys = { all: ['fee-offers'] as const };

export const offersQuery = (request: string) =>
  queryOptions({
    queryKey: [...feeKeys.all, 'list', request] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/fee-offers', { params: { query: { request, limit: 100 } }, signal })),
    refetchInterval: poll.record,
  });

export const componentsQuery = (offer: string) =>
  queryOptions({
    queryKey: [...feeKeys.all, 'components', offer] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/fee-components', { params: { query: { offer, limit: 100 } }, signal })),
  });

export const usePropose = (request: string, version: number | undefined) =>
  useCommand(
    (
      body: {
        purpose: 'initial' | 'transport';
        distance_km?: number;
        fees: Charge[];
        deposit: number;
        policy: string;
      },
      headers,
    ) =>
      unwrap(
        api.POST('/requests/{id}/offers', {
          params: { path: { id: request }, header: { ...headers, ...ifMatchOf(version) } },
          body: body as never,
        }),
      ),
    { refresh: [feeKeys.all, ['requests'], ['records']] },
  );

export const usePublish = (offer: Pick<FeeOffer, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/fee-offers/{id}/publish', {
          params: { path: { id: offer.id }, header: { ...headers, ...ifMatch(offer.version) } },
        }),
      ),
    { refresh: [feeKeys.all, ['requests']] },
  );

export const useReview = (offer: Pick<FeeOffer, 'id' | 'version'>) =>
  useCommand(
    (
      body: { decision: 'approve' | 'return'; charges?: Charge[]; deposit?: number; reason?: string },
      headers,
    ) =>
      unwrap(
        api.POST('/fee-offers/{id}/review', {
          params: { path: { id: offer.id }, header: { ...headers, ...ifMatch(offer.version) } },
          body: body as never,
        }),
      ),
    { refresh: [feeKeys.all, ['requests']] },
  );
