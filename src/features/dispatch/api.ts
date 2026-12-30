import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';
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
    (
      body: {
        code: string;
        name: string;
        boundary: { type: 'Polygon'; coordinates: number[][][] };
        active: boolean;
      },
      headers,
    ) => unwrap(api.POST('/districts', { params: { header: headers }, body })),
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

export type Dispatch = RecordOf<'dispatch'>;
export type Delay = RecordOf<'delay'>;
export type WaitingJob = RecordOf<'job'>;
export type WaitingRequest = RecordOf<'request'>;
export const dispatchKeys = { all: ['dispatches'] as const };

/** Confirmed jobs: the ones still waiting for a team. Their district and hazard come from their request. */
export const waitingJobsQuery = () =>
  queryOptions({
    queryKey: ['dispatch-board', 'jobs'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs', { params: { query: { state: 'confirmed', limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
export const confirmedRequestsQuery = () =>
  queryOptions({
    queryKey: ['dispatch-board', 'requests'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/requests', { params: { query: { state: 'confirmed', limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
export const eligibleQuery = (district: string, job: string) =>
  queryOptions({
    queryKey: ['dispatch-board', 'eligible', district, job] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/districts/{id}/eligible', { params: { path: { id: district }, query: { job } }, signal }),
      ),
    refetchInterval: poll.queue,
  });
export const dispatchesQuery = () =>
  queryOptions({
    queryKey: [...dispatchKeys.all, 'list'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/dispatches', { params: { query: { limit: 100 } }, signal })),
    refetchInterval: poll.live,
  });

export interface SendDispatch {
  team: string;
  engineer?: string;
  technician?: string;
  driver?: string;
  unit?: string;
  tow_provider?: string;
  eta: string;
  origin: string;
  destination?: string;
  route?: string;
  readiness: Record<'qualifications' | 'equipment' | 'supplies' | 'vehicle_ready', boolean> & {
    checklist: string[];
    notes?: string;
  };
}
export const useSendDispatch = (job: Pick<WaitingJob, 'id' | 'version'>) =>
  useCommand(
    (body: SendDispatch, headers) =>
      unwrap(
        api.POST('/jobs/{id}/dispatch', {
          params: { path: { id: job.id }, header: { ...headers, ...ifMatch(job.version) } },
          body,
        }),
      ),
    { refresh: [dispatchKeys.all, ['dispatch-board'], ['jobs'], teamKeys.all] },
  );
export type DispatchEvent = 'accept' | 'arrive' | 'finish' | 'fail' | 'cancel';
/** The crew reports from its own app. Operations records the same step when the crew calls in. */
export const useMoveDispatch = (d: Pick<Dispatch, 'id' | 'version'>) =>
  useCommand(
    (body: { event: DispatchEvent; captured: string; reason?: string }, headers) =>
      unwrap(
        api.POST('/dispatches/{id}/status', {
          params: { path: { id: d.id }, header: { ...headers, ...ifMatch(d.version) } },
          body,
        }),
      ),
    { refresh: [dispatchKeys.all, ['dispatch-board'], ['jobs'], teamKeys.all] },
  );
export const useRecordDelay = () =>
  useCommand(
    (
      body: {
        job: string;
        dispatch?: string;
        source: Delay['source'];
        starts: string;
        ends?: string;
        reason: string;
      },
      headers,
    ) => unwrap(api.POST('/delays', { params: { header: headers }, body })),
    { refresh: [['dispatch-board']] },
  );

export const useTowDecision = (report: string, version: number | undefined) =>
  useCommand(
    (body: { decision: 'approve' | 'reject'; reason: string }, headers) =>
      unwrap(
        api.POST('/field-reports/{id}/tow-decision', {
          params: { path: { id: report }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    { refresh: [['jobs'], ['fee-offers'], ['requests'], ['records']] },
  );

export const jobByIdQuery = (id: string) =>
  queryOptions({
    queryKey: ['jobs', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/jobs/{id}', { params: { path: { id } }, signal })),
  });
