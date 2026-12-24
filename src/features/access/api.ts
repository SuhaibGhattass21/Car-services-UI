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

/** Staff sign-in. The cookie is set by the server; the answer only says when it ends. */
export const useSignIn = () =>
  useCommand(
    (body: { login: string; password: string; second_factor?: string }, headers) =>
      unwrap(api.POST('/auth/staff', { params: { header: headers }, body })),
    { refresh: [sessionKeys.all] },
  );

/** Second factor enrolment (used by account activation, 2.3). */
export const useEnrollMfa = () =>
  useCommand(
    (body: { enrollment: string; code: string }, headers) =>
      unwrap(api.POST('/auth/mfa/enroll', { params: { header: headers }, body })),
    { refresh: [sessionKeys.all] },
  );

export const useActivate = () =>
  useCommand(
    (body: { invitation: string; password: string }, headers) =>
      unwrap(api.POST('/auth/activate', { params: { header: headers }, body })),
    { refresh: [] },
  );

export const useActivationFactor = () =>
  useCommand(
    (body: { enrollment: string; code: string }, headers) =>
      unwrap(api.POST('/auth/activation-factor', { params: { header: headers }, body })),
    { refresh: [] },
  );

export const useRecover = () =>
  useCommand(
    (body: { login: string }, headers) =>
      unwrap(api.POST('/auth/recover', { params: { header: headers }, body })),
    { refresh: [] },
  );

export const useReset = () =>
  useCommand(
    (body: { recovery: string; password: string }, headers) =>
      unwrap(api.POST('/auth/reset', { params: { header: headers }, body })),
    { refresh: [] },
  );

export const useSignOut = () =>
  useCommand((_: void, headers) => unwrap(api.POST('/auth/logout', { params: { header: headers } })), {
    refresh: [],
  });

export const sessionsQuery = () =>
  queryOptions({
    queryKey: ['sessions', 'own'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/auth/sessions', { signal })),
  });

export const useRevokeSession = (id: string) =>
  useCommand(
    (_: void, headers) =>
      unwrap(api.POST('/auth/sessions/{id}/revoke', { params: { path: { id }, header: headers } })),
    { refresh: [['sessions']] },
  );
