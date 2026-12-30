import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

export type QcReport = RecordOf<'qc_report'>;
export type WorkOrder = RecordOf<'work_order'>;
export type Question = RecordOf<'question'>;
export const qcKeys = { all: ['qc'] as const };

/** Finished work still waiting for an independent check. */
export const completedWorkQuery = () =>
  queryOptions({
    queryKey: [...qcKeys.all, 'completed-work'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/work-orders', { params: { query: { state: 'completed', limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });

export const reportsQuery = (work?: string) =>
  queryOptions({
    queryKey: [...qcKeys.all, 'reports', work ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/qc-reports', { params: { query: { work, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });

export const workOrderQuery = (id: string) =>
  queryOptions({
    queryKey: [...qcKeys.all, 'work', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/work-orders/{id}', { params: { path: { id } }, signal })),
  });

/** The criteria of a QC form template: one question each, critical ones flagged. */
export const criteriaQuery = (template: string) =>
  queryOptions({
    queryKey: [...qcKeys.all, 'criteria', template] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/templates/{id}/fields', { params: { path: { id: template } }, signal })),
    retry: false,
  });

export interface Check {
  criterion: string;
  result: 'pass' | 'fail' | 'na';
  critical: boolean;
  note?: string;
  corrective?: string;
}
export interface Inspection {
  template: string;
  method: 'remote' | 'physical';
  items: Check[];
  findings: string;
  evidence: string[];
}

/**
 * Two steps of one inspection: the checklist is saved as the QC form, then the report is recorded against it.
 * Each step has its own idempotency key derived from the attempt's key.
 */
export const useInspect = (work: string, version: number | undefined) =>
  useCommand(
    async (input: Inspection, headers) => {
      const step = (n: number) => ({ 'Idempotency-Key': `${headers['Idempotency-Key']}-${n}` });
      const answers = input.items.map((i) =>
        i.result === 'na'
          ? { question: i.criterion, status: 'na' as const }
          : {
              question: i.criterion,
              status: 'answered' as const,
              value: { value: i.result === 'pass' },
              ...(i.note ? { note: i.note } : {}),
            },
      );
      const form = await unwrap(
        api.POST('/forms', {
          params: { header: step(1) },
          body: { template: input.template, work, answers, captured: new Date().toISOString() } as never,
        }),
      );
      return unwrap(
        api.POST('/work-orders/{id}/qc', {
          params: { path: { id: work }, header: { ...step(2), ...ifMatchOf(version) } },
          body: {
            form: form.id,
            method: input.method,
            items: input.items,
            findings: input.findings,
            evidence: input.evidence,
          },
        }),
      );
    },
    { refresh: [qcKeys.all, ['work-orders']] },
  );

export type ReleaseException = RecordOf<'release_exception'>;

export const releaseExceptionsQuery = (report: string) =>
  queryOptions({
    queryKey: [...qcKeys.all, 'release-exceptions', report] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/release-exceptions', { params: { query: { report, limit: 20 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

/** The votes of the departments on one report. Read by Manager and Super Admin only; others see their seats as waiting. */
export const reportVotesQuery = () =>
  queryOptions({
    queryKey: [...qcKeys.all, 'votes'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/approvals', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

type R = Pick<QcReport, 'id' | 'version'>;
const guard = (r: R, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(r.version) });
const refresh = { refresh: [qcKeys.all, ['work-orders'], ['tasks']] };

export const useDecideReport = (r: R) =>
  useCommand(
    (body: { result: 'pass' | 'fail' | 'conditional' }, h) =>
      unwrap(
        api.POST('/qc-reports/{id}/decide', { params: { path: { id: r.id }, header: guard(r, h) }, body }),
      ),
    refresh,
  );
/** Replays or retrieves the consequence of a failed check: the corrective order and the task. It never makes a second one. */
export const useRouteReport = (r: R) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/qc-reports/{id}/route', { params: { path: { id: r.id }, header: guard(r, h) } })),
    refresh,
  );
export const useDisclose = (r: R) =>
  useCommand(
    (body: { findings: string }, h) =>
      unwrap(
        api.POST('/qc-reports/{id}/disclose', { params: { path: { id: r.id }, header: guard(r, h) }, body }),
      ),
    refresh,
  );
