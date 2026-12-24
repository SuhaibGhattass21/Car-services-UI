import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type SupportCase = RecordOf<'support_case'>;
export type Job = RecordOf<'job'>;
export const supportKeys = { all: ['support'] as const };

export const casesQuery = (state?: SupportCase['state'], key?: string) =>
  queryOptions({
    queryKey: [...supportKeys.all, 'list', key ?? state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/support-cases', { params: { query: { state, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const caseQuery = (id: string) =>
  queryOptions({
    queryKey: [...supportKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/support-cases/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });
export const jobQuery = (id: string) =>
  queryOptions({
    queryKey: [...supportKeys.all, 'job', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/jobs/{id}', { params: { path: { id } }, signal })),
    retry: false,
  });
/** The jobs a case could be about: the same car, or else the same customer. */
export const candidateJobsQuery = (filter: { vehicle?: string; owner?: string }) =>
  queryOptions({
    queryKey: [...supportKeys.all, 'candidates', filter] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs', { params: { query: { ...filter, limit: 50 } }, signal })),
    retry: false,
  });

export interface NewCase {
  kind: SupportCase['kind'];
  job?: string;
  customer?: string;
  vehicle?: string;
  summary: string;
}
export const useOpenCase = () =>
  useCommand(
    (body: NewCase, headers) => unwrap(api.POST('/support-cases', { params: { header: headers }, body })),
    { refresh: [supportKeys.all] },
  );

type C = Pick<SupportCase, 'id' | 'version'>;
const guard = (c: C, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(c.version) });
export const useAssess = (c: C) =>
  useCommand(
    (body: { original_job: string; recurring: boolean; notes: string }, h) =>
      unwrap(
        api.POST('/support-cases/{id}/assess', { params: { path: { id: c.id }, header: guard(c, h) }, body }),
      ),
    { refresh: [supportKeys.all] },
  );
export const useResolve = (c: C) =>
  useCommand(
    (body: { resolution: string }, h) =>
      unwrap(
        api.POST('/support-cases/{id}/resolve', {
          params: { path: { id: c.id }, header: guard(c, h) },
          body,
        }),
      ),
    { refresh: [supportKeys.all] },
  );
export const useCloseCase = (c: C) =>
  useCommand(
    (body: { outcome: string }, h) =>
      unwrap(
        api.POST('/support-cases/{id}/close', { params: { path: { id: c.id }, header: guard(c, h) }, body }),
      ),
    { refresh: [supportKeys.all] },
  );
