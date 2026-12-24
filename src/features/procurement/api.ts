import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { useCommand } from '@/shared/api/use-command';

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
