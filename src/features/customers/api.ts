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

export type Vehicle = RecordOf<'vehicle'>;
export type Ownership = RecordOf<'ownership'>;
export interface VehicleFilters {
  make?: string;
  model?: string;
  color?: string;
}
export const vehiclesQuery = (f: VehicleFilters = {}) =>
  queryOptions({
    queryKey: [...customerKeys.all, 'vehicles', f] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/vehicles', { params: { query: { ...f, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
export const vehicleQuery = (id: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, 'vehicle', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/vehicles/{id}', { params: { path: { id } }, signal })),
  });
/** Notes and VIN of a car: their own request, for assigned technical staff only. */
export const technicalQuery = (id: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, 'vehicle', id, 'technical'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/vehicles/{id}/technical', { params: { path: { id } }, signal })),
    retry: false,
  });
export const vehicleOwnershipsQuery = (vehicle: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, 'vehicle', vehicle, 'ownerships'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/ownerships', { params: { query: { vehicle, limit: 100 } }, signal })),
    retry: false,
  });
export const vehicleJobsQuery = (vehicle: string) =>
  queryOptions({
    queryKey: [...customerKeys.all, 'vehicle', vehicle, 'jobs'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/jobs', { params: { query: { vehicle, limit: 100 } }, signal })),
    retry: false,
  });

export interface NewVehicle {
  make: string;
  model: string;
  model_year: number;
  plate: string;
  color?: string;
  vin?: string;
  mileage?: number;
  declaration: boolean;
  customer_id?: string;
}
export const useRegisterVehicle = () =>
  useCommand(
    (body: NewVehicle, headers) => unwrap(api.POST('/vehicles', { params: { header: headers }, body })),
    {
      refresh: [customerKeys.all],
    },
  );
export const useWriteNotes = (v: Pick<Vehicle, 'id' | 'version'>) =>
  useCommand(
    (body: { notes?: string; mileage?: number }, headers) =>
      unwrap(
        api.PATCH('/vehicles/{id}', {
          params: { path: { id: v.id }, header: { ...headers, ...ifMatch(v.version) } },
          body,
        }),
      ),
    { refresh: [customerKeys.all] },
  );
export const useTransfer = (v: Pick<Vehicle, 'id' | 'version'>) =>
  useCommand(
    (body: { new_customer: string; consent: string; shared_jobs: string[]; effective_at: string }, headers) =>
      unwrap(
        api.POST('/vehicles/{id}/transfer', {
          params: { path: { id: v.id }, header: { ...headers, ...ifMatch(v.version) } },
          body,
        }),
      ),
    { refresh: [customerKeys.all] },
  );

export type Interaction = RecordOf<'interaction'>;
export interface InteractionFilters {
  customer?: string;
  request?: string;
  job?: string;
}
export const interactionsQuery = (f: InteractionFilters = {}) =>
  queryOptions({
    queryKey: [...customerKeys.all, 'interactions', f] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/interactions', { params: { query: { ...f, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export interface NewInteraction extends InteractionFilters {
  channel: Interaction['channel'];
  direction: Interaction['direction'];
  occurred: string;
  summary: string;
  outcome: string;
  follow_up?: string;
  visibility: Interaction['visibility'];
}
export const useLogContact = () =>
  useCommand(
    (body: NewInteraction, headers) =>
      unwrap(api.POST('/interactions', { params: { header: headers }, body })),
    {
      refresh: [customerKeys.all],
    },
  );
export const useCompleteFollowUp = (i: Pick<Interaction, 'id' | 'version'>) =>
  useCommand(
    (body: { outcome: string }, headers) =>
      unwrap(
        api.POST('/interactions/{id}/complete', {
          params: { path: { id: i.id }, header: { ...headers, ...ifMatch(i.version) } },
          body,
        }),
      ),
    { refresh: [customerKeys.all] },
  );
