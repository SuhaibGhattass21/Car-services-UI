import { queryOptions } from '@tanstack/react-query';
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
