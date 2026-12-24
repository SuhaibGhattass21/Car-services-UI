import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { useCommand } from '@/shared/api/use-command';
import { ifMatch } from '@/shared/api/use-command';

export type Resource = RecordOf<'resource'>;
export type Reservation = RecordOf<'reservation'>;
export type WorkOrder = RecordOf<'work_order'>;
export const workshopKeys = { all: ['workshop'] as const };

export const resourcesQuery = () =>
  queryOptions({
    queryKey: [...workshopKeys.all, 'resources'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/resources', { params: { query: { limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const reservationsQuery = () =>
  queryOptions({
    queryKey: [...workshopKeys.all, 'reservations'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/reservations', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.queue,
  });
/** Orders that can still take a booking. */
export const openOrdersQuery = () =>
  queryOptions({
    queryKey: [...workshopKeys.all, 'orders'] as const,
    queryFn: async ({ signal }) => {
      const pages = await Promise.all(
        (['authorized', 'in_progress'] as const).map((state) =>
          unwrap(api.GET('/work-orders', { params: { query: { state, limit: 100 } }, signal })),
        ),
      );
      return pages.flatMap((p) => p.items);
    },
  });

export interface NewReservation {
  work: string;
  resource: string;
  starts: string;
  ends: string;
  priority: number;
}
export const useBook = () =>
  useCommand(
    (body: NewReservation, headers) =>
      unwrap(api.POST('/reservations', { params: { header: headers }, body })),
    {
      refresh: [workshopKeys.all],
    },
  );
export const useEndReservation = (r: Pick<Reservation, 'id' | 'version'>, action: 'cancel' | 'release') =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST(`/reservations/{id}/${action}`, {
          params: { path: { id: r.id }, header: { ...headers, ...ifMatch(r.version) } },
          body,
        }),
      ),
    { refresh: [workshopKeys.all] },
  );
export interface NewResource {
  workshop: string;
  kind: Resource['kind'];
  staff?: string;
  label: string;
  specialty: string;
  available: boolean;
}
export const useAddResource = () =>
  useCommand(
    (body: NewResource, headers) => unwrap(api.POST('/resources', { params: { header: headers }, body })),
    {
      refresh: [workshopKeys.all],
    },
  );

export type RepairLog = RecordOf<'repair_log'>;
export type Consumption = RecordOf<'consumption'>;
export const workOrderQuery = (id: string) =>
  queryOptions({
    queryKey: [...workshopKeys.all, 'order', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/work-orders/{id}', { params: { path: { id } }, signal })),
  });
export const repairLogsQuery = (work: string) =>
  queryOptions({
    queryKey: [...workshopKeys.all, 'logs', work] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/repair-logs', { params: { query: { work, limit: 100 } }, signal })),
    refetchInterval: poll.record,
  });
export const consumptionsQuery = (work: string) =>
  queryOptions({
    queryKey: [...workshopKeys.all, 'consumptions', work] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/consumptions', { params: { query: { work, limit: 100 } }, signal })),
    refetchInterval: poll.record,
  });
/** What is left of one purchased line, as the server counts it. The portal never subtracts. */
export const balanceQuery = (line: string) =>
  queryOptions({
    queryKey: [...workshopKeys.all, 'balance', line] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/purchase-lines/{id}/balance', { params: { path: { id: line } }, signal })),
    retry: false,
  });

export interface NewLog {
  work: string;
  performed: string;
  tests: string;
  result: RepairLog['result'];
  completed: string;
  outcome?: string;
}
export const useWriteLog = () =>
  useCommand(
    (body: NewLog, headers) => unwrap(api.POST('/repair-logs', { params: { header: headers }, body })),
    {
      refresh: [workshopKeys.all],
    },
  );
export interface NewConsumption {
  work: string;
  movement?: string;
  description: string;
  qty: number;
  unit: string;
}
export const useConsume = () =>
  useCommand(
    (body: NewConsumption, headers) =>
      unwrap(api.POST('/consumptions', { params: { header: headers }, body })),
    {
      refresh: [workshopKeys.all],
    },
  );
