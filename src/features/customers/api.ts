import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Customer = RecordOf<'customer'>;
export const customerKeys = { all: ['customers'] as const };

export const customersQuery = (key?: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, 'list', key ?? ''] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/customers', { params: { query: { limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
export const customerQuery = (id: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/customers/{id}', { params: { path: { id } }, signal })),
  });
/**
 * The only place a phone number comes from (R-23). It is kept for no time at all: `gcTime: 0` drops it the moment
 * nothing shows it, and the page removes it when the person hides it.
 */
export const contactKey = (id: string) => [...customerKeys.all, id, 'contact'] as const;
export const contactQuery = (id: string) =>
  queryOptions({
    queryKey: contactKey(id),
    queryFn: ({ signal }) => unwrap(api.GET('/customers/{id}/contact', { params: { path: { id } }, signal })),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchInterval: false,
    retry: false,
  });
export const ownershipsQuery = (customer: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, customer, 'ownerships'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/ownerships', { params: { query: { customer, limit: 100 } }, signal })),
    retry: false,
  });
export const customerRequestsQuery = (owner: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, owner, 'requests'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/requests', { params: { query: { owner, limit: 50 } }, signal })),
    retry: false,
  });
export const customerJobsQuery = (owner: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, owner, 'jobs'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/jobs', { params: { query: { owner, limit: 50 } }, signal })),
    retry: false,
  });

export const useRegister = () =>
  useCommand(
    (body: { full_name: string; phone: string; email?: string; challenge_id: string }, headers) =>
      unwrap(api.POST('/customers', { params: { header: headers }, body })),
    { refresh: [customerKeys.all] },
  );
export const useDeactivate = (c: Pick<Customer, 'id' | 'version'>) =>
  useCommand(
    (body: { case_id: string }, headers) =>
      unwrap(
        api.POST('/customers/{id}/deactivate', {
          params: { path: { id: c.id }, header: { ...headers, ...ifMatch(c.version) } },
          body,
        }),
      ),
    { refresh: [customerKeys.all] },
  );
