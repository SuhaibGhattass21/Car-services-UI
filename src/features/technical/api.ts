import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type WorkOrder = RecordOf<'work_order'>;
export const workKeys = { all: ['work-orders'] as const };

export const workOrdersQuery = (filters: { job?: string; state?: WorkOrder['state'] } = {}, key?: string) =>
  queryOptions({
    queryKey: [...workKeys.all, 'list', key ?? JSON.stringify(filters)] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/work-orders', { params: { query: { ...filters, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });

export const workOrderQuery = (id: string) =>
  queryOptions({
    queryKey: [...workKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/work-orders/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });

/** The approved scope of the work: what, how many and of what kind. The answer carries no price, by contract (R-11). */
export const specificationQuery = (id: string) =>
  queryOptions({
    queryKey: [...workKeys.all, id, 'specification'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/work-orders/{id}/specification', { params: { path: { id } }, signal })),
    retry: false,
  });

export const requestItemsFor = (request: string) =>
  queryOptions({
    queryKey: ['requests', request, 'items'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/request-items', { params: { query: { request, limit: 100 } }, signal })),
    retry: false,
  });

type Versioned = Pick<WorkOrder, 'id' | 'version'>;
const guard = (w: Versioned, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(w.version) });
const refresh = { refresh: [workKeys.all, ['jobs']] };

export const useCreateWorkOrder = (job: string) =>
  useCommand(
    (body: { item: string; scope: string; workshop?: string; due?: string }, headers) =>
      unwrap(api.POST('/jobs/{id}/work-orders', { params: { path: { id: job }, header: headers }, body })),
    refresh,
  );

export const useAssign = (w: Versioned) =>
  useCommand(
    (body: { workshop: string; reason?: string }, headers) =>
      unwrap(
        api.POST('/work-orders/{id}/assign', {
          params: { path: { id: w.id }, header: guard(w, headers) },
          body,
        }),
      ),
    refresh,
  );

export const useTransition = (w: Versioned) =>
  useCommand(
    (
      body: { event: 'authorize' | 'start' | 'complete' | 'cancel'; evidence?: string[]; reason?: string },
      headers,
    ) =>
      unwrap(
        api.POST('/work-orders/{id}/transition', {
          params: { path: { id: w.id }, header: guard(w, headers) },
          body,
        }),
      ),
    refresh,
  );
