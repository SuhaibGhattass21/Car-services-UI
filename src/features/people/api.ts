import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';
import { target } from '@/shared/api/version';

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

export type Shift = RecordOf<'shift'>;
export type Leave = RecordOf<'leave_request'>;
export const shiftsQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'shifts'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/shifts', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.queue,
  });
export const leaveQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'leave'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/leave-requests', { params: { query: { state: 'approved', limit: 500 } }, signal })),
    retry: false,
  });
export const useAddShift = () =>
  useCommand(
    (body: { staff: string; starts: string; ends: string }, headers) =>
      unwrap(api.POST('/shifts', { params: { header: headers }, body })),
    {
      refresh: [peopleKeys.all],
    },
  );
export const useCancelShift = (s: Pick<Shift, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/shifts/{id}/cancel', {
          params: { path: { id: s.id }, header: { ...headers, ...ifMatch(s.version) } },
          body,
        }),
      ),
    { refresh: [peopleKeys.all, ['tasks']] },
  );

export type Attendance = RecordOf<'attendance'>;
export const attendanceQuery = (state?: Attendance['state']) =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'attendance', state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/attendance', { params: { query: { state, limit: 300 } }, signal })),
    refetchInterval: poll.queue,
  });
/** One review command. Its input carries the record, so approving several sends one command each, each with its own key. */
export const useReview = () =>
  useCommand(
    (input: { id: string; version: number; decision: 'approve' | 'return'; reason?: string }, headers) =>
      unwrap(
        api.POST('/attendance/{id}/review', {
          params: { path: { id: input.id }, header: { ...headers, ...ifMatch(input.version) } },
          body: { decision: input.decision, ...(input.reason ? { reason: input.reason } : {}) },
        }),
      ),
    { refresh: [peopleKeys.all] },
  );

export const leaveRequestsQuery = (state?: Leave['state']) =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'leave-requests', state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/leave-requests', { params: { query: { state, limit: 300 } }, signal })),
    refetchInterval: poll.queue,
  });
export const useDecideLeave = (l: Pick<Leave, 'id' | 'version'>) =>
  useCommand(
    (body: { decision: 'approve' | 'reject'; reason?: string }, headers) =>
      unwrap(
        api.POST('/leave-requests/{id}/decide', {
          params: { path: { id: l.id }, header: { ...headers, ...ifMatch(l.version) } },
          body,
        }),
      ),
    { refresh: [peopleKeys.all, ['tasks']] },
  );

export type Training = RecordOf<'training'>;
export type Evaluation = RecordOf<'evaluation'>;
export const trainingsQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'trainings'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/trainings', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.queue,
  });
export interface NewTraining {
  staff: string;
  category: Training['category'];
  skill: string;
  trainer?: string;
  completed?: string;
  expires?: string;
  proof?: string;
}
export const useAddTraining = () =>
  useCommand(
    (body: NewTraining, headers) => unwrap(api.POST('/trainings', { params: { header: headers }, body })),
    { refresh: [peopleKeys.all] },
  );
export const useVerifyTraining = (t: Pick<Training, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/trainings/{id}/verify', {
          params: { path: { id: t.id }, header: { ...headers, ...ifMatch(t.version) } },
        }),
      ),
    { refresh: [peopleKeys.all] },
  );
export const evaluationsQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'evaluations'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/evaluations', { params: { query: { limit: 300 } }, signal })),
    retry: false,
  });
export const useWriteEvaluation = () =>
  useCommand(
    (body: { staff: string; starts: string; ends: string; comments: string }, headers) =>
      unwrap(api.POST('/evaluations', { params: { header: headers }, body })),
    { refresh: [peopleKeys.all] },
  );

export interface Clock {
  items: { id: string; version?: number; starts: string; ends: string; state: string }[];
  /** The server's clock at the moment the answer arrived, from the response's own Date header. */
  serverMs: number;
  /** The device's clock at that same moment, so the two can be compared. */
  deviceMs: number;
}
/** My shifts for a window. Also tells the time as the server knows it: the page shows that, never the device's. */
export const myRosterQuery = (starts: string, ends: string) =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'me', 'roster', starts, ends] as const,
    queryFn: async ({ signal }): Promise<Clock> => {
      const { data, response } = await api.GET('/me/roster', { params: { query: { starts, ends } }, signal });
      const date = Date.parse(response.headers.get('date') ?? '');
      const items = (data as { items?: Clock['items'] } | Clock['items'] | undefined) ?? [];
      return {
        items: Array.isArray(items) ? items : (items.items ?? []),
        serverMs: Number.isNaN(date) ? Date.now() : date,
        deviceMs: Date.now(),
      };
    },
    refetchInterval: poll.live,
    refetchIntervalInBackground: false,
  });
export const myAttendanceQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'me', 'attendance'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/me/attendance', { signal })),
    refetchInterval: poll.record,
  });
export const myTrainingQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'me', 'training'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/me/training', { signal })),
  });
export const myLeaveQuery = () =>
  queryOptions({
    queryKey: [...peopleKeys.all, 'me', 'leave'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/leave-requests', { params: { query: { limit: 100 } }, signal })),
    refetchInterval: poll.record,
  });

const mine = { refresh: [peopleKeys.all] };
/** `/me/roster` and `/me/attendance` carry no version yet (backend-questions Q85), so it is read just before the press. */
type Own = { id: string; version?: number };
const versionOf = async (own: Own, targetType: string) =>
  own.version ??
  (
    await unwrap(
      api.GET('/records/{id}/version', {
        params: { path: { id: own.id }, query: { target_type: targetType } },
      }),
    )
  ).version;
export const useCheckIn = () =>
  useCommand(
    async (shift: Own, headers) =>
      unwrap(
        api.POST('/shifts/{id}/check-in', {
          params: {
            path: { id: shift.id },
            header: { ...headers, ...ifMatch(await versionOf(shift, target.shift)) },
          },
        }),
      ),
    mine,
  );
export const useCheckOut = () =>
  useCommand(
    async (record: Own, headers) =>
      unwrap(
        api.POST('/attendance/{id}/check-out', {
          params: {
            path: { id: record.id },
            header: { ...headers, ...ifMatch(await versionOf(record, target.attendance)) },
          },
        }),
      ),
    mine,
  );
export const useCorrect = (a: { id: string; version: number }) =>
  useCommand(
    (body: { check_in: string; check_out: string; reason: string }, headers) =>
      unwrap(
        api.POST('/attendance/{id}/correct', {
          params: { path: { id: a.id }, header: { ...headers, ...ifMatch(a.version) } },
          body,
        }),
      ),
    mine,
  );
export const useRequestLeave = () =>
  useCommand(
    (body: { staff: string; starts: string; ends: string; category: string; reason?: string }, headers) =>
      unwrap(api.POST('/leave-requests', { params: { header: headers }, body })),
    mine,
  );
export const useWithdraw = (l: { id: string; version: number }) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/leave-requests/{id}/withdraw', {
          params: { path: { id: l.id }, header: { ...headers, ...ifMatch(l.version) } },
          body,
        }),
      ),
    mine,
  );
export const useCompleteTraining = (t: { id: string; version: number }) =>
  useCommand(
    (body: { proof?: string; completed: string }, headers) =>
      unwrap(
        api.POST('/trainings/{id}/complete', {
          params: { path: { id: t.id }, header: { ...headers, ...ifMatch(t.version) } },
          body,
        }),
      ),
    mine,
  );
