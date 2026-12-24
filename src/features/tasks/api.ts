import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Task = RecordOf<'task'>;
export interface TaskFilters {
  state?: Task['state'];
  owner?: string;
  department?: string;
  job?: string;
  request?: string;
  work?: string;
}

export const taskKeys = {
  all: ['tasks'] as const,
  list: (f: TaskFilters) => ['tasks', 'list', f] as const,
  one: (id: string) => ['tasks', id] as const,
};

export const tasksQuery = (query: TaskFilters) =>
  queryOptions({
    queryKey: taskKeys.list(query),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/tasks', { params: { query: { ...query, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });

export const taskQuery = (id: string) =>
  queryOptions({
    queryKey: taskKeys.one(id),
    queryFn: ({ signal }) => unwrap(api.GET('/tasks/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });

export const useClaim = (task: Pick<Task, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/tasks/{id}/claim', {
          params: { path: { id: task.id }, header: { ...headers, ...ifMatch(task.version) } },
        }),
      ),
    { refresh: [taskKeys.all] },
  );

export const useSubmit = (task: Pick<Task, 'id' | 'version'>) =>
  useCommand(
    (body: { result_id: string }, headers) =>
      unwrap(
        api.POST('/tasks/{id}/submit', {
          params: { path: { id: task.id }, header: { ...headers, ...ifMatch(task.version) } },
          body,
        }),
      ),
    { refresh: [taskKeys.all] },
  );

export type Transition = RecordOf<'transition'>;

/** The contract filters transitions by actor only, so the history of one task is picked out here (Q19). */
export const transitionsQuery = () =>
  queryOptions({
    queryKey: ['transitions', 'all'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/transitions', { params: { query: { limit: 500 } }, signal })),
    staleTime: 15_000,
  });

const key = ['tasks'] as const;
const on = (task: Pick<Task, 'id' | 'version'>) => ({ path: { id: task.id } });

export const useRoute = (task: Pick<Task, 'id' | 'version'>) =>
  useCommand(
    (body: { decision: 'approve' | 'return'; reason?: string }, headers) =>
      unwrap(
        api.POST('/tasks/{id}/route', {
          params: { ...on(task), header: { ...headers, ...ifMatch(task.version) } },
          body,
        }),
      ),
    { refresh: [key, ['transitions']] },
  );

export const useReassign = (task: Pick<Task, 'id' | 'version'>) =>
  useCommand(
    (body: { staff: string; reason: string }, headers) =>
      unwrap(
        api.POST('/tasks/{id}/reassign', {
          params: { ...on(task), header: { ...headers, ...ifMatch(task.version) } },
          body,
        }),
      ),
    { refresh: [key, ['transitions']] },
  );

export const useCancelTask = (task: Pick<Task, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/tasks/{id}/cancel', {
          params: { ...on(task), header: { ...headers, ...ifMatch(task.version) } },
          body,
        }),
      ),
    { refresh: [key, ['transitions']] },
  );

export const useParallel = (task: Pick<Task, 'id' | 'version'>) =>
  useCommand(
    (body: { successor: string }, headers) =>
      unwrap(
        api.POST('/tasks/{id}/parallel', {
          params: { ...on(task), header: { ...headers, ...ifMatch(task.version) } },
          body,
        }),
      ),
    { refresh: [key, ['transitions']] },
  );

export type Approval = RecordOf<'approval'>;
export type ExceptionRecord = RecordOf<'exception_record'>;

/** The contract filters votes by department and voter only; one record's votes are picked out in the browser (Q20). */
export const approvalsQuery = () =>
  queryOptions({
    queryKey: ['approvals', 'all'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/approvals', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

export interface Vote {
  target_type: string;
  target: string;
  revision: number;
  action: string;
  decision: 'approve' | 'reject';
  reason?: string;
}

export const useVote = () =>
  useCommand((body: Vote, headers) => unwrap(api.POST('/approvals', { params: { header: headers }, body })), {
    refresh: [['approvals'], ['exception-records']],
  });

export const exceptionsQuery = (state?: ExceptionRecord['state']) =>
  queryOptions({
    queryKey: ['exception-records', 'list', state ?? null] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/exception-records', { params: { query: { state, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });

export const useCreateException = () =>
  useCommand(
    (
      body: {
        target_type: string;
        target: string;
        revision: number;
        action: string;
        reason: string;
        evidence?: string;
      },
      headers,
    ) => unwrap(api.POST('/exception-records', { params: { header: headers }, body })),
    { refresh: [['exception-records']] },
  );

export const useApplyException = (record: Pick<ExceptionRecord, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/exception-records/{id}/apply', {
          params: { path: { id: record.id }, header: { ...headers, ...ifMatch(record.version) } },
        }),
      ),
    { refresh: [['exception-records'], ['approvals']] },
  );
