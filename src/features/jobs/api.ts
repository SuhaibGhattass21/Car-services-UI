import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { useCommand } from '@/shared/api/use-command';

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

const refresh = { refresh: [jobKeys.all, ['job-holds']] };

export const usePlaceHold = (job: string) =>
  useCommand(
    (body: { reason: string; next_action: string; work?: string }, headers) =>
      unwrap(api.POST('/jobs/{id}/hold', { params: { path: { id: job }, header: headers }, body })),
    refresh,
  );

export const useClearHold = (hold: string) =>
  useCommand(
    (body: { evidence: string }, headers) =>
      unwrap(api.POST('/job-holds/{id}/clear', { params: { path: { id: hold }, header: headers }, body })),
    refresh,
  );

export const usePublishMilestone = (job: string, onDone?: (r: { id: string; version: number }) => void) =>
  useCommand(
    (
      body: { code: string; message_ar: string; message_en: string; eta?: string; evidence?: string[] },
      headers,
    ) => unwrap(api.POST('/jobs/{id}/milestones', { params: { path: { id: job }, header: headers }, body })),
    { refresh: [], onDone },
  );
