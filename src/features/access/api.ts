import { queryOptions } from '@tanstack/react-query';
import type { RecordOf } from '@/shared/api/types';
import { api, unwrap } from '@/shared/api/client';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

export const sessionKeys = { all: ['session'] as const };

export const sessionQuery = () =>
  queryOptions({
    queryKey: sessionKeys.all,
    queryFn: async ({ signal }) => {
      const me = await unwrap(api.GET('/auth/me', { signal }));
      // The server says `null` for what it does not have, such as a photo; the portal reads "absent".
      return {
        ...me,
        profile: me.profile ? { ...me.profile, photo: me.profile.photo ?? undefined } : undefined,
      };
    },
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
    async (_: void, headers) => {
      // A session carries no version in its list, so the current one is read just before ending it.
      const { version } = await recordVersion(id, 'session');
      return unwrap(
        api.POST('/auth/sessions/{id}/revoke', {
          params: { path: { id }, header: { ...headers, ...ifMatchOf(version) } },
        }),
      );
    },
    { refresh: [['sessions']] },
  );

export type Department = RecordOf<'department'>;
export type Role = RecordOf<'role'>;
export type GrantRule = RecordOf<'grant_rule'>;

export const accessKeys = { all: ['access-admin'] as const };
const list = <T>(key: string, get: (signal: AbortSignal) => Promise<{ items: T[] }>) =>
  queryOptions({ queryKey: [...accessKeys.all, key] as const, queryFn: ({ signal }) => get(signal) });

export const departmentsQuery = () =>
  list('departments', (signal) =>
    unwrap(api.GET('/departments', { params: { query: { limit: 200 } }, signal })),
  );
export const rolesQuery = () =>
  list('roles', (signal) => unwrap(api.GET('/roles', { params: { query: { limit: 500 } }, signal })));
export const grantRulesQuery = (role: string) =>
  queryOptions({
    queryKey: [...accessKeys.all, 'grant-rules', role] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/grant-rules', { params: { query: { role, limit: 500 } }, signal })),
  });

export const useCreateDepartment = () =>
  useCommand(
    (body: { code: string; name_ar: string; name_en: string; active: boolean }, headers) =>
      unwrap(api.POST('/departments', { params: { header: headers }, body })),
    { refresh: [accessKeys.all] },
  );
export const useCreateRole = () =>
  useCommand(
    (body: { code: string; department?: string; label: string; active: boolean }, headers) =>
      unwrap(api.POST('/roles', { params: { header: headers }, body })),
    { refresh: [accessKeys.all] },
  );
export const useCreateGrantRule = () =>
  useCommand(
    (body: { role: string; operation: string; scope: GrantRule['scope']; active: boolean }, headers) =>
      unwrap(api.POST('/grant-rules', { params: { header: headers }, body })),
    { refresh: [accessKeys.all] },
  );
export const useSetGrants = (role: Pick<Role, 'id' | 'version'>) =>
  useCommand(
    (body: { grants: string[]; reason: string }, headers) =>
      unwrap(
        api.POST('/roles/{id}/permissions', {
          params: { path: { id: role.id }, header: { ...headers, ...ifMatch(role.version) } },
          body,
        }),
      ),
    { refresh: [accessKeys.all, ['sessions']] },
  );

export type StaffRole = RecordOf<'staff_role'>;
export type Delegation = RecordOf<'delegation'>;

export const staffRolesQuery = () =>
  queryOptions({
    queryKey: [...accessKeys.all, 'staff-roles'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/staff-roles', { params: { query: { limit: 500 } }, signal })),
  });
export const delegationsQuery = () =>
  queryOptions({
    queryKey: [...accessKeys.all, 'delegations'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/delegations', { params: { query: { limit: 500 } }, signal })),
  });

export const useInvite = () =>
  useCommand(
    (body: { login: string; email: string; kind: 'staff' | 'contractor' }, headers) =>
      unwrap(api.POST('/identities', { params: { header: headers }, body })),
    { refresh: [accessKeys.all] },
  );
export const useDisableIdentity = (id: string) =>
  useCommand(
    async (body: { reason: string }, headers) => {
      const { version } = await recordVersion(id, 'identity');
      return unwrap(
        api.POST('/identities/{id}/disable', {
          params: { path: { id }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      );
    },
    { refresh: [accessKeys.all, ['staff'], ['tasks']] },
  );
export const useGiveRole = () =>
  useCommand(
    (body: { staff: string; role: string; starts: string; ends?: string }, headers) =>
      unwrap(api.POST('/staff-roles', { params: { header: headers }, body })),
    { refresh: [accessKeys.all] },
  );
export const useDelegate = () =>
  useCommand(
    (
      body: {
        department: string;
        manager: string;
        delegate: string;
        starts: string;
        ends: string;
        reason: string;
      },
      headers,
    ) => unwrap(api.POST('/delegations', { params: { header: headers }, body })),
    { refresh: [accessKeys.all] },
  );

// Page access: who may open what. Proposed operations, see docs/contract/proposed.md P-02 to P-04.
export const pageAccessKeys = { all: ['page-access'] as const };
export const accessPeopleQuery = () =>
  queryOptions({
    queryKey: [...pageAccessKeys.all, 'people'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/access/people', { signal })),
  });
export const accessRequestsQuery = () =>
  queryOptions({
    queryKey: [...pageAccessKeys.all, 'requests'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/access/requests', { signal })),
  });
export const useSetPage = (person: string) =>
  useCommand(
    (body: { page: string; on: boolean }, headers) =>
      unwrap(
        api.POST('/access/people/{id}/pages', { params: { path: { id: person }, header: headers }, body }),
      ),
    { refresh: [pageAccessKeys.all, ['home']] },
  );
export const useAskAccess = () =>
  useCommand(
    (body: { page: string; reason: string }, headers) =>
      unwrap(api.POST('/access/requests', { params: { header: headers }, body })),
    { refresh: [pageAccessKeys.all] },
  );
export const useDecideAccess = (id: string) =>
  useCommand(
    (body: { decision: 'approve' | 'reject' }, headers) =>
      unwrap(api.POST('/access/requests/{id}/decide', { params: { path: { id }, header: headers }, body })),
    { refresh: [pageAccessKeys.all, ['home'], ['notices']] },
  );
