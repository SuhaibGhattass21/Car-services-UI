import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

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

/** The latest independent check of this work, for the people who did it. Never the inspector's notes. */
export const qualityResultQuery = (id: string) =>
  queryOptions({
    queryKey: [...workKeys.all, id, 'quality'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/work-orders/{id}/qc-result', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

type Versioned = Pick<WorkOrder, 'id' | 'version'>;
const guard = (w: Versioned, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(w.version) });
const refresh = { refresh: [workKeys.all, ['jobs']] };

export const useCreateWorkOrder = (job: string, version: number | undefined) =>
  useCommand(
    (body: { item: string; scope: string; workshop?: string; due?: string }, headers) =>
      unwrap(
        api.POST('/jobs/{id}/work-orders', {
          params: { path: { id: job }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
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

export type Diagnosis = RecordOf<'diagnosis'>;
export const diagKeys = { all: ['diagnoses'] as const };

export const diagnosesQuery = (work: string) =>
  queryOptions({
    queryKey: [...diagKeys.all, 'work', work] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/diagnoses', { params: { query: { work, limit: 50 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

/** The labour price of one diagnosis. It is a separate read, so only the roles allowed to see it ever ask (R-11). */
export const diagnosisCostQuery = (id: string) =>
  queryOptions({
    queryKey: [...diagKeys.all, id, 'cost'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/diagnoses/{id}/cost', { params: { path: { id } }, signal })),
    retry: false,
  });

/** What Operations reads: findings, components, the proposal and severity. Labour cost is left out by the server. */
export const technicalReviewQuery = (id: string) =>
  queryOptions({
    queryKey: [...diagKeys.all, id, 'review'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/diagnoses/{id}/technical-review', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

export interface NewDiagnosis {
  work: string;
  workshop?: string;
  form: string;
  symptoms: string;
  findings: string;
  components: string[];
  proposed: string;
  labor: number;
  severity: string;
  eta: string;
  notes?: string;
}
export const useCreateDiagnosis = () =>
  useCommand(
    (body: NewDiagnosis, headers) => unwrap(api.POST('/diagnoses', { params: { header: headers }, body })),
    { refresh: [diagKeys.all] },
  );

type D = Pick<Diagnosis, 'id' | 'version'>;
const dg = (d: D, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(d.version) });
export const useSubmitDiagnosis = (d: D) =>
  useCommand(
    (_: void, headers) =>
      unwrap(api.POST('/diagnoses/{id}/submit', { params: { path: { id: d.id }, header: dg(d, headers) } })),
    { refresh: [diagKeys.all, workKeys.all] },
  );
export const useDecideDiagnosis = (d: D) =>
  useCommand(
    (body: { decision: 'validate' | 'return' | 'reassign'; reason?: string }, headers) =>
      unwrap(
        api.POST('/diagnoses/{id}/decide', { params: { path: { id: d.id }, header: dg(d, headers) }, body }),
      ),
    { refresh: [diagKeys.all, workKeys.all] },
  );
export const useReviseDiagnosis = (d: D) =>
  useCommand(
    (body: { form: string; findings: string; proposed: string; labor: number; reason: string }, headers) =>
      unwrap(
        api.POST('/diagnoses/{id}/revise', { params: { path: { id: d.id }, header: dg(d, headers) }, body }),
      ),
    { refresh: [diagKeys.all] },
  );

export type Feedback = RecordOf<'internal_feedback'>;

/** Read only by Operations Manager, Operations and Super Admin. No other role ever asks for it (R-12). */
export const feedbackQuery = (work: string) =>
  queryOptions({
    queryKey: ['work-orders', work, 'feedback'] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/work-orders/{id}/feedback', {
          params: { path: { id: work }, query: { limit: 100 } },
          signal,
        }),
      ),
    retry: false,
  });

export const useWriteFeedback = (work: string, version: number | undefined) =>
  useCommand(
    (body: { workshop: string; findings: string; recommendations?: string; evidence?: string[] }, headers) =>
      unwrap(
        api.POST('/work-orders/{id}/feedback', {
          params: { path: { id: work }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    { refresh: [] },
  );
