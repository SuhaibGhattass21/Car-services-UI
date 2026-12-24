import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Staff = RecordOf<'staff'>;
export const peopleKeys = { all: ['people'] as const };

export const staffListQuery = (department?: string, key?: string) =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'list', department ?? 'all', key ?? ''] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/staff', { params: { query: { department, limit: 300 } }, signal })),
    refetchInterval: poll.queue,
  });
export const staffQuery = (id: string) =>
  queryOptions({
    queryKey: [...peopleKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/staff/{id}', { params: { path: { id } }, signal })),
  });
export const departmentOptionsQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'departments'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/departments', { params: { query: { limit: 200 } }, signal })),
    retry: false,
  });

export interface NewStaff {
  actor: string;
  employee_no: string;
  full_name: string;
  phone: string;
  contact?: string;
  department: string;
  manager?: string;
  job_title: string;
  employment: Staff['employment'];
  start_date: string;
  end_date?: string;
  active: boolean;
}
export const useAddStaff = () =>
  useCommand((body: NewStaff, headers) => unwrap(api.POST('/staff', { params: { header: headers }, body })), {
    refresh: [peopleKeys.all],
  });
export const useSuspend = (s: Pick<Staff, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/staff/{id}/suspend', {
          params: { path: { id: s.id }, header: { ...headers, ...ifMatch(s.version) } },
          body,
        }),
      ),
    { refresh: [peopleKeys.all, ['tasks']] },
  );
