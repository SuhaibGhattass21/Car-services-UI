import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Provider = RecordOf<'provider'>;
export type Compatibility = RecordOf<'compatibility'>;
export const procKeys = { all: ['procurement'] as const };

export const providersQuery = (key?: string) =>
  queryOptions({
    queryKey: [...procKeys.all, 'providers', key ?? ''] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/providers', { params: { query: { limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const providerQuery = (id: string) =>
  queryOptions({
    queryKey: [...procKeys.all, 'provider', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/providers/{id}', { params: { path: { id } }, signal })),
  });
/** The one read of prices and terms. Only Finance and Procurement call it; Operations never does (R-11). */
export const commercialQuery = (id: string) =>
  queryOptions({
    queryKey: [...procKeys.all, 'provider', id, 'commercial'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/providers/{id}/commercial', { params: { path: { id } }, signal })),
    retry: false,
  });
export const compatibilitiesQuery = (provider: string) =>
  queryOptions({
    queryKey: [...procKeys.all, 'compat', provider] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/compatibilities', { params: { query: { provider, limit: 200 } }, signal })),
    retry: false,
  });

export interface NewProvider {
  name: string;
  kind: Provider['kind'];
  internal: boolean;
  phone: string;
  address: string;
  contacts: unknown;
  capabilities: unknown[];
  pricing?: string;
  terms?: string;
  availability?: string;
  active: boolean;
}
export const useAddProvider = () =>
  useCommand(
    (body: NewProvider, headers) =>
      unwrap(api.POST('/providers', { params: { header: headers }, body: body as never })),
    {
      refresh: [procKeys.all],
    },
  );
export const useAddCompatibility = (provider: string) =>
  useCommand(
    (body: { make: string; model?: string; category?: string; specification?: string }, headers) =>
      unwrap(api.POST('/compatibilities', { params: { header: headers }, body: { provider, ...body } })),
    { refresh: [procKeys.all] },
  );

export type PartRequest = RecordOf<'part_request'>;
export type SupplierOffer = RecordOf<'supplier_offer'>;

export const partRequestsQuery = (state?: PartRequest['state'], key?: string) =>
  queryOptions({
    queryKey: [...procKeys.all, 'parts', key ?? state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/part-requests', { params: { query: { state, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
export const partRequestQuery = (id: string) =>
  queryOptions({
    queryKey: [...procKeys.all, 'part', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/part-requests/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });
/** Costs. Only Procurement calls this: Technical never receives a cost (R-11). */
export const offersQuery = (part: string) =>
  queryOptions({
    queryKey: [...procKeys.all, 'offers', part] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/supplier-offers', { params: { query: { part, limit: 100 } }, signal })),
    retry: false,
  });
export const openOrdersForPartsQuery = () =>
  queryOptions({
    queryKey: [...procKeys.all, 'orders'] as const,
    queryFn: async ({ signal }) => {
      const pages = await Promise.all(
        (['authorized', 'in_progress'] as const).map((state) =>
          unwrap(api.GET('/work-orders', { params: { query: { state, limit: 100 } }, signal })),
        ),
      );
      return pages.flatMap((p) => p.items);
    },
  });

export interface NewPart {
  work: string;
  description: string;
  qty: number;
  unit: string;
  specification: string;
  condition: string;
  brand?: string;
  notes?: string;
  needed?: string;
}
export const useRequestPart = () =>
  useCommand(
    (body: NewPart, headers) => unwrap(api.POST('/part-requests', { params: { header: headers }, body })),
    { refresh: [procKeys.all] },
  );
export const useAvailability = (p: Pick<PartRequest, 'id' | 'version'>) =>
  useCommand(
    (body: { state: 'unavailable' | 'available'; offer?: string }, headers) =>
      unwrap(
        api.POST('/part-requests/{id}/availability', {
          params: { path: { id: p.id }, header: { ...headers, ...ifMatch(p.version) } },
          body,
        }),
      ),
    { refresh: [procKeys.all, ['jobs']] },
  );
export const useCancelPart = (p: Pick<PartRequest, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/part-requests/{id}/cancel', {
          params: { path: { id: p.id }, header: { ...headers, ...ifMatch(p.version) } },
          body,
        }),
      ),
    { refresh: [procKeys.all] },
  );
export const useAddOffer = (part: string) =>
  useCommand(
    (
      body: { provider: string; cost: number; available: number; valid_until?: string; terms?: string },
      headers,
    ) => unwrap(api.POST('/supplier-offers', { params: { header: headers }, body: { part, ...body } })),
    { refresh: [procKeys.all] },
  );
