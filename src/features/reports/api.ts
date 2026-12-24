import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';

/** One figure: what it is, its quantity or signed amount, its unit and how many records stand behind it. */
export interface Metric {
  code: string;
  value?: number;
  signed_amount?: number;
  unit: string;
  group?: string;
  count?: number;
}
export interface Window {
  starts: string;
  ends: string;
  department?: string;
}
export const reportQuery = (key: string, w: Window) =>
  queryOptions({
    queryKey: ['reports', key, w] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/reports/{report}', {
          params: {
            path: { report: key },
            query: { starts: w.starts, ends: w.ends, department: w.department },
          },
          signal,
        }),
      ),
    refetchInterval: poll.record,
    retry: false,
  });
export const departmentOptionsQuery = () =>
  queryOptions({
    queryKey: ['reports', 'departments'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/departments', { params: { query: { limit: 200 } }, signal })),
    retry: false,
  });
