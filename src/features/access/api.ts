import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { useCommand } from '@/shared/api/use-command';

export const sessionKeys = { all: ['session'] as const };

export const sessionQuery = () =>
  queryOptions({
    queryKey: sessionKeys.all,
    queryFn: ({ signal }) => unwrap(api.GET('/auth/me', { signal })),
    staleTime: 60_000,
    retry: false,
  });

/** Rotates the session cookie. The new expiry arrives with the next `/auth/me`. */
export const useRefreshSession = () =>
  useCommand((_: void, headers) => unwrap(api.POST('/auth/refresh', { params: { header: headers } })), {
    refresh: [sessionKeys.all],
  });

/** The current version of a record, for `If-Match` when a screen holds only an id. */
export const recordVersion = (id: string, targetType: string) =>
  unwrap(api.GET('/records/{id}/version', { params: { path: { id }, query: { target_type: targetType } } }));
