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
