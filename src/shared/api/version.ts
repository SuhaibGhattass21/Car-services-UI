import { queryOptions, useQuery } from '@tanstack/react-query';
import { api, unwrap } from './client';

/**
 * The current version of a record, for `If-Match`, when the screen holds only a projection without it (a revision list).
 * It is read when a decision dialog opens, so the version the person confirms is the one they were looking at.
 */
export const versionQuery = (id: string, targetType: string) =>
  queryOptions({
    queryKey: ['records', id, 'version', targetType] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/records/{id}/version', {
          params: { path: { id }, query: { target_type: targetType } },
          signal,
        }),
      ),
    staleTime: 0,
    gcTime: 0,
  });

/**
 * `target_type` names for `GET /records/{id}/version`. The contract does not list the accepted values (backend-questions
 * Q85), so every guess lives here and nowhere else.
 */
export const target = {
  job: 'job',
  request: 'request',
  work: 'work_order',
  custody: 'custody',
  fieldReport: 'field_report',
  hold: 'job_hold',
  purchaseLine: 'purchase_line',
  trackSource: 'track_source',
  shift: 'shift',
  attendance: 'attendance',
  file: 'file',
  quotation: 'quotation',
} as const;

/** The version the person is looking at, read when the dialog or screen that acts on the record opens. */
export const useVersionOf = (id: string, targetType: string) =>
  useQuery({ ...versionQuery(id, targetType), enabled: Boolean(id) }).data?.version;
