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

export type Warranty = RecordOf<'warranty'>;
export type Claim = RecordOf<'claim'>;

export const warrantiesQuery = () =>
  queryOptions({
    queryKey: [...supportKeys.all, 'warranties'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/warranties', { params: { query: { limit: 200 } }, signal })),
    retry: false,
  });
export const warrantyQuery = (id: string) =>
  queryOptions({
    queryKey: [...supportKeys.all, 'warranty', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/warranties/{id}', { params: { path: { id } }, signal })),
    retry: false,
  });
export const claimsQuery = (key?: string) =>
  queryOptions({
    queryKey: [...supportKeys.all, 'claims', key ?? ''] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/claims', { params: { query: { limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const claimQuery = (id: string) =>
  queryOptions({
    queryKey: [...supportKeys.all, 'claim', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/claims/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });

export interface NewWarranty {
  line: string;
  provider: string;
  terms: string;
  starts?: string;
  ends?: string;
  start_event: string;
  exclusions?: string;
  evidence?: string;
}
export const useRecordWarranty = () =>
  useCommand(
    (body: NewWarranty, headers) => unwrap(api.POST('/warranties', { params: { header: headers }, body })),
    { refresh: [supportKeys.all] },
  );
export const useOpenClaim = () =>
  useCommand(
    (body: { support: string; coverage?: string; issue: string }, headers) =>
      unwrap(api.POST('/claims', { params: { header: headers }, body })),
    { refresh: [supportKeys.all] },
  );
export const useReviewClaim = (c: C) =>
  useCommand(
    (body: { eligibility: string }, h) =>
      unwrap(api.POST('/claims/{id}/review', { params: { path: { id: c.id }, header: guard(c, h) }, body })),
    { refresh: [supportKeys.all] },
  );
export const useDecideClaim = (c: C) =>
  useCommand(
    (
      body: {
        decision: 'accept' | 'reject';
        eligibility: string;
        resolution: string;
        corrective_job?: string;
      },
      h,
    ) =>
      unwrap(api.POST('/claims/{id}/decide', { params: { path: { id: c.id }, header: guard(c, h) }, body })),
    { refresh: [supportKeys.all] },
  );

export type Survey = RecordOf<'survey'>;
export const surveysQuery = (key?: string) =>
  queryOptions({
    queryKey: [...supportKeys.all, 'surveys', key ?? ''] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/surveys', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.queue,
  });
