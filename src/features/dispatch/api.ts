import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';
import { poll } from '@/shared/api/polling';

export type District = RecordOf<'district'>;
export const districtKeys = { all: ['districts'] as const };

export const districtsQuery = () =>
  queryOptions({
    queryKey: districtKeys.all,
    queryFn: ({ signal }) => unwrap(api.GET('/districts', { params: { query: { limit: 200 } }, signal })),
  });

export const useCreateDistrict = () =>
  useCommand(
    (body: { code: string; name: string; boundary: Record<string, unknown>; active: boolean }, headers) =>
      unwrap(api.POST('/districts', { params: { header: headers }, body })),
    { refresh: [districtKeys.all] },
  );

export type Team = RecordOf<'team'>;
export type TeamMember = RecordOf<'team_member'>;
export const teamKeys = { all: ['teams'] as const };

export const teamsQuery = () =>
  queryOptions({
    queryKey: [...teamKeys.all, 'list'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/teams', { params: { query: { limit: 200 } }, signal })),
    refetchInterval: poll.record,
  });
export const teamMembersQuery = () =>
  queryOptions({
    queryKey: [...teamKeys.all, 'members'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/team-members', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.record,
  });

const refresh = { refresh: [teamKeys.all] };
type Versioned = Pick<Team, 'id' | 'version'>;
const guard = (t: Versioned, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(t.version) });

export const useCreateTeam = () =>
  useCommand(
    (body: { district: string; name: string; skills: string[] }, headers) =>
      unwrap(api.POST('/teams', { params: { header: headers }, body })),
    refresh,
  );
export const useSetAvailability = (t: Versioned) =>
  useCommand(
    (body: { status: Team['status']; reason?: string }, headers) =>
      unwrap(
        api.POST('/teams/{id}/availability', {
          params: { path: { id: t.id }, header: guard(t, headers) },
          body,
        }),
      ),
    refresh,
  );
export const useMoveDistrict = (t: Versioned) =>
  useCommand(
    (body: { district: string; starts: string }, headers) =>
      unwrap(
        api.POST('/teams/{id}/district', { params: { path: { id: t.id }, header: guard(t, headers) }, body }),
      ),
    refresh,
  );
export const useAddMember = (t: Versioned) =>
  useCommand(
    (body: { staff: string; starts: string; ends?: string }, headers) =>
      unwrap(
        api.POST('/teams/{id}/members', { params: { path: { id: t.id }, header: guard(t, headers) }, body }),
      ),
    refresh,
  );

export type FleetUnit = RecordOf<'fleet_unit'>;
export type FleetEvent = RecordOf<'fleet_event'>;
export const fleetKeys = { all: ['fleet'] as const };

export const unitsQuery = () =>
  queryOptions({
    queryKey: [...fleetKeys.all, 'units'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/fleet-units', { params: { query: { limit: 200 } }, signal })),
  });
export const unitQuery = (id: string) =>
  queryOptions({
    queryKey: [...fleetKeys.all, 'unit', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/fleet-units/{id}', { params: { path: { id } }, signal })),
  });
export const eventsQuery = (unit?: string) =>
  queryOptions({
    queryKey: [...fleetKeys.all, 'events', unit ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/fleet-events', { params: { query: { unit, limit: 500 } }, signal })),
  });

export const useCreateUnit = () =>
  useCommand(
    (
      body: {
        plate: string;
        kind: string;
        capacity: string;
        team?: string;
        driver?: string;
        odometer: number;
      },
      headers,
    ) => unwrap(api.POST('/fleet-units', { params: { header: headers }, body })),
    { refresh: [fleetKeys.all] },
  );
export const useRecordEvent = () =>
  useCommand(
    (
      body: {
        unit: string;
        kind: FleetEvent['kind'];
        occurred: string;
        meter?: number;
        liters?: number;
        next_due?: string;
        notes?: string;
      },
      headers,
    ) => unwrap(api.POST('/fleet-events', { params: { header: headers }, body })),
    { refresh: [fleetKeys.all] },
  );
