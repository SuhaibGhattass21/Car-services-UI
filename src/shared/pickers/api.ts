import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';

const PAGE = 500;

/** A reference family, cached for the whole session: the options do not change while someone works. */
export const lookupQuery = (family: string, parent?: string) =>
  queryOptions({
    queryKey: ['reference', family, parent ?? null] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/reference/{family}', {
          params: { path: { family }, query: { parent, limit: PAGE } },
          signal,
        }),
      ),
    staleTime: Infinity,
    gcTime: Infinity,
  });

export type Staff = RecordOf<'staff'>;
export const staffQuery = () =>
  queryOptions({
    queryKey: ['staff', 'picker'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/staff', { params: { query: { limit: PAGE } }, signal })),
    staleTime: 5 * 60_000,
    retry: false,
  });

export const customersQuery = () =>
  queryOptions({
    queryKey: ['customers', 'picker'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/customers', { params: { query: { limit: PAGE } }, signal })),
    staleTime: 5 * 60_000,
    retry: false,
  });

export const vehiclesQuery = (filter: { make?: string; model?: string; color?: string } = {}) =>
  queryOptions({
    queryKey: ['vehicles', 'picker', filter] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/vehicles', { params: { query: { ...filter, limit: PAGE } }, signal })),
    staleTime: 60_000,
    retry: false,
  });

export const partnersQuery = (make?: string) =>
  queryOptions({
    queryKey: ['partners', 'availability', make ?? null] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/partners/availability', { params: { query: { make, limit: PAGE } }, signal })),
    staleTime: 30_000,
    retry: false,
  });

/** Districts as a pick list (SA and Operations read it; others get the id field, as with staff). */
export const districtOptionsQuery = () =>
  queryOptions({
    queryKey: ['districts', 'picker'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/districts', { params: { query: { limit: PAGE } }, signal })),
    staleTime: 5 * 60_000,
    retry: false,
  });

/** Approved pricing policies for a new offer. Finance and SA read them; Operations types the policy id. */
export const policyOptionsQuery = () =>
  queryOptions({
    queryKey: ['policies', 'picker'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/policies', { params: { query: { limit: PAGE } }, signal })) as Promise<{
        items: RecordOf<'policy'>[];
      }>,
    staleTime: 60_000,
    retry: false,
  });
