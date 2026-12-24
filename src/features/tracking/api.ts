import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Tracking = RecordOf<'tracking'>;
export type Position = RecordOf<'position'>;
export const trackKeys = { all: ['tracking'] as const };

/** Polled for the board. React Query pauses it while the tab is hidden, so a hidden tab sends nothing. */
export const fleetMapQuery = (district?: string) =>
  queryOptions({
    queryKey: [...trackKeys.all, 'map', district ?? 'all'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/fleet/map', { params: { query: { district } }, signal })),
    refetchInterval: poll.live,
    refetchIntervalInBackground: false,
  });

export const jobLocationQuery = (job: string) =>
  queryOptions({
    queryKey: [...trackKeys.all, 'job', job] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs/{id}/location', { params: { path: { id: job } }, signal })),
    refetchInterval: poll.live,
    refetchIntervalInBackground: false,
  });

export const sessionsQuery = () =>
  queryOptions({
    queryKey: [...trackKeys.all, 'sessions'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/tracking', { params: { query: { limit: 200 } }, signal })),
    refetchInterval: poll.record,
  });

export const positionsQuery = (id: string, from: string, until: string) =>
  queryOptions({
    queryKey: [...trackKeys.all, 'positions', id, from, until] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/tracking/{id}/positions', { params: { path: { id }, query: { from, until } }, signal }),
      ),
  });

export interface StartTracking {
  job?: string;
  vehicle?: string;
  unit?: string;
  device: string;
  authority: string;
}
export const useStartTracking = () =>
  useCommand(
    (body: StartTracking, headers) => unwrap(api.POST('/tracking', { params: { header: headers }, body })),
    { refresh: [trackKeys.all] },
  );

export const useEndTracking = (t: Pick<Tracking, 'id' | 'version'>) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(
        api.POST('/tracking/{id}/end', {
          params: { path: { id: t.id }, header: { ...headers, ...ifMatch(t.version) } },
          body,
        }),
      ),
    { refresh: [trackKeys.all] },
  );

export const useAuthorizeSource = () =>
  useCommand(
    (input: { target: string; kind: 'vehicle' | 'unit'; device: string; authority: string }, headers) => {
      const { target, ...body } = input;
      return unwrap(
        api.POST('/track-sources/{id}/authorize', {
          params: { path: { id: target }, header: headers },
          body,
        }),
      );
    },
    { refresh: [trackKeys.all] },
  );
