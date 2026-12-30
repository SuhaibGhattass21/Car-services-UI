import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import { useCommand } from '@/shared/api/use-command';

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

export interface ExportJob {
  id: string;
  state: 'queued' | 'running' | 'ready' | 'failed' | 'expired';
  asset?: string;
  expires?: string;
}
export const exportStatusQuery = (id: string, live: boolean) =>
  queryOptions({
    queryKey: ['exports', id] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/exports/{id}/status', { params: { path: { id } }, signal })) as Promise<ExportJob>,
    refetchInterval: live ? poll.live : false,
    refetchIntervalInBackground: false,
    retry: false,
  });
export const useExport = () =>
  useCommand(
    (
      body: {
        report: string;
        filters: { starts: string; ends: string } & Record<string, string>;
        format: 'pdf' | 'xlsx';
      },
      headers,
    ) => unwrap(api.POST('/exports', { params: { header: headers }, body })),
    { refresh: [['exports']] },
  );
