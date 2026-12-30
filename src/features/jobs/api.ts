import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

export type Job = RecordOf<'job'>;
export type JobHold = RecordOf<'job_hold'>;
export type WorkOrder = RecordOf<'work_order'>;
export const jobKeys = { all: ['jobs'] as const, one: (id: string) => ['jobs', id] as const };

export const jobsQuery = (state?: Job['state'], key?: string) =>
  queryOptions({
    queryKey: [...jobKeys.all, 'list', key ?? state ?? ''] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/jobs', { params: { query: { state, limit: 50 } }, signal })),
    refetchInterval: poll.queue,
  });

export const jobQuery = (id: string) =>
  queryOptions({
    queryKey: jobKeys.one(id),
    queryFn: ({ signal }) => unwrap(api.GET('/jobs/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });

export const holdsQuery = (job: string) =>
  queryOptions({
    queryKey: ['jobs', job, 'holds'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/job-holds', { params: { query: { job, limit: 100 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

export const workOrdersQuery = (job: string) =>
  queryOptions({
    queryKey: ['jobs', job, 'work-orders'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/work-orders', { params: { query: { job, limit: 100 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

const refresh = { refresh: [jobKeys.all, ['job-holds'], ['records']] };

export const usePlaceHold = (job: string, version: number | undefined) =>
  useCommand(
    (body: { reason: string; next_action: string; work?: string }, headers) =>
      unwrap(
        api.POST('/jobs/{id}/hold', {
          params: { path: { id: job }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    refresh,
  );

export const useClearHold = (hold: { id: string; version: number }) =>
  useCommand(
    (body: { evidence: string }, headers) =>
      unwrap(
        api.POST('/job-holds/{id}/clear', {
          params: { path: { id: hold.id }, header: { ...headers, ...ifMatch(hold.version) } },
          body,
        }),
      ),
    refresh,
  );

export const usePublishMilestone = (
  job: string,
  version: number | undefined,
  onDone?: (r: { id: string; version: number }) => void,
) =>
  useCommand(
    (
      body: { code: string; message_ar: string; message_en: string; eta?: string; evidence?: string[] },
      headers,
    ) =>
      unwrap(
        api.POST('/jobs/{id}/milestones', {
          params: { path: { id: job }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    { refresh: [['records']], onDone },
  );

export type Invoice = RecordOf<'invoice'>;

/** Read-only facts for the closing list. They are shown, never decided on (R-01). */
export const jobInvoicesQuery = (job: string) =>
  queryOptions({
    queryKey: ['jobs', job, 'invoices'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/invoices', { params: { query: { job, limit: 50 } }, signal })),
    retry: false,
  });
export const qcReportsQuery = () =>
  queryOptions({
    queryKey: ['jobs', 'qc-reports'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/qc-reports', { params: { query: { limit: 200 } }, signal })),
    retry: false,
  });
export const requestItemsQuery = (request: string) =>
  queryOptions({
    queryKey: ['jobs', 'request-items', request] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/requests/{id}/items', {
          params: { path: { id: request }, query: { limit: 100 } as never },
          signal,
        }),
      ),
    retry: false,
  });
export const serviceOptionsQuery = () =>
  queryOptions({
    queryKey: ['jobs', 'services'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/services', { params: { query: { limit: 200 } }, signal })),
  });

type J = Pick<Job, 'id' | 'version'>;
const guard = (j: J, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(j.version) });
const finishing = { refresh: [jobKeys.all, ['work-orders'], ['tasks']] };

export const useRelease = (j: J) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/jobs/{id}/release', { params: { path: { id: j.id }, header: guard(j, h) } })),
    finishing,
  );
export const useClose = (j: J) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/jobs/{id}/close', { params: { path: { id: j.id }, header: guard(j, h) } })),
    finishing,
  );
export const useTerminate = (j: J) =>
  useCommand(
    (body: { reason: string }, h) =>
      unwrap(api.POST('/jobs/{id}/terminate', { params: { path: { id: j.id }, header: guard(j, h) }, body })),
    finishing,
  );
export const useReclassify = (j: J) =>
  useCommand(
    (body: { item: string; service: string; reason: string }, h) =>
      unwrap(
        api.POST('/jobs/{id}/reclassify', { params: { path: { id: j.id }, header: guard(j, h) }, body }),
      ),
    finishing,
  );
export const useLinked = (j: J) =>
  useCommand(
    (body: { service_ids: string[]; reason: string }, h) =>
      unwrap(api.POST('/jobs/{id}/linked', { params: { path: { id: j.id }, header: guard(j, h) }, body })),
    { refresh: [jobKeys.all, ['requests']] },
  );
export const useReopen = (j: J) =>
  useCommand(
    (body: { exception_id: string }, h) =>
      unwrap(api.POST('/jobs/{id}/reopen', { params: { path: { id: j.id }, header: guard(j, h) }, body })),
    finishing,
  );
