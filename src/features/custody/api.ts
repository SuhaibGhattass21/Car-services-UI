import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

export type Custody = RecordOf<'custody'>;
export type Leg = RecordOf<'leg'>;
export type Job = RecordOf<'job'>;
export const custodyKeys = { all: ['custody'] as const };

export const custodiesQuery = (state?: Custody['state'], key?: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'list', key ?? state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/custodies', { params: { query: { state, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
export const custodyQuery = (id: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/custodies/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });
export const linkedJobsQuery = (custody: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, custody, 'jobs'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/jobs', { params: { query: { custody, limit: 50 } }, signal })),
    retry: false,
  });
export const legsQuery = (custody: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, custody, 'legs'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/legs', { params: { query: { custody, limit: 100 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });
/** The measured position of the car of a job: where it was last seen, never who holds it. */
export const locationQuery = (job: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'location', job] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs/{id}/location', { params: { path: { id: job } }, signal })),
    refetchInterval: poll.live,
    refetchIntervalInBackground: false,
    retry: false,
  });
export const jobQuery = (id: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'job', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/jobs/{id}', { params: { path: { id } }, signal })),
  });

export const useOpenCustody = (job: string, version: number | undefined) =>
  useCommand(
    (body: { vehicle: string }, headers) =>
      unwrap(
        api.POST('/jobs/{id}/custody', {
          params: { path: { id: job }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    { refresh: [custodyKeys.all, ['jobs'], ['records']] },
  );

export interface NewLeg {
  job: string;
  custody: string;
  kind: Leg['kind'];
  mode: Leg['mode'];
  origin: string;
  destination: string;
  planned: string;
  offer?: string;
}
export const usePlanLeg = () =>
  useCommand((body: NewLeg, headers) => unwrap(api.POST('/legs', { params: { header: headers }, body })), {
    refresh: [custodyKeys.all],
  });

export type LegEvent = 'authorize' | 'depart' | 'arrive' | 'complete' | 'cancel';
export const useLegEvent = (leg: Pick<Leg, 'id' | 'version'>) =>
  useCommand(
    (body: { event: LegEvent; reason?: string }, headers) =>
      unwrap(
        api.POST('/legs/{id}/transition', {
          params: { path: { id: leg.id }, header: { ...headers, ...ifMatch(leg.version) } },
          body,
        }),
      ),
    { refresh: [custodyKeys.all, ['jobs']] },
  );

export type Handover = RecordOf<'handover'>;
export type Signature = RecordOf<'signature'>;

export const handoversQuery = (custody: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, custody, 'handovers'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/handovers', { params: { query: { custody, limit: 100 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });
export const handoverQuery = (id: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'handover', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/handovers/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });
/** The sealed packet as applied: its digest is what signatures are checked against. */
export const packetQuery = (id: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'handover', id, 'packet'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/handovers/{id}/packet', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });
export const signaturesQuery = (handover: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'handover', handover, 'signatures'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/signatures', { params: { query: { handover, limit: 20 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

export interface NewHandover {
  job: string;
  kind: Handover['kind'];
  from_party: string;
  to_party: string;
  location: string;
  captured: string;
  pin_at?: string;
  lat?: number;
  lon?: number;
  mileage?: number;
  fuel_pct?: number;
  exterior?: string;
  interior?: string;
  damage?: string;
  belongings?: string;
  keys?: string;
  note?: string;
  evidence?: string[];
  exception?: string;
}
export const useCreateHandover = (custody: string, version: number | undefined) =>
  useCommand(
    (body: NewHandover, headers) =>
      unwrap(
        api.POST('/custodies/{id}/handovers', {
          params: { path: { id: custody }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    {
      refresh: [custodyKeys.all, ['records']],
    },
  );

export const useSeal = (h: Pick<Handover, 'id' | 'version'>) =>
  useCommand(
    (body: { evidence: string[]; pin_at?: string; exception?: string }, headers) =>
      unwrap(
        api.POST('/handovers/{id}/submit', {
          params: { path: { id: h.id }, header: { ...headers, ...ifMatch(h.version) } },
          body,
        }),
      ),
    { refresh: [custodyKeys.all] },
  );

import { attachmentsQuery } from '@/shared/evidence/api';

/** Sealed packets waiting for a person to compare them and decide. */
export const pendingHandoversQuery = (key?: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'inbox', key ?? ''] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/handovers', { params: { query: { state: 'pending', limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
/** The last verified packet of the same chain: what the car looked like before this one. */
export const verifiedHandoversQuery = (custody: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, custody, 'verified'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/handovers', { params: { query: { custody, state: 'verified', limit: 50 } }, signal })),
    retry: false,
  });
/** Preview only. The server checks again under lock when the handover is verified (R-17). */
export const releaseCheckQuery = (custody: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, custody, 'release-check'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/custodies/{id}/release-check', { params: { path: { id: custody } }, signal })),
    retry: false,
  });
/** Photos of one packet. The contract lists attachments by asset only, so the page filters the visible ones by target. */
export const packetPhotosQuery = (handover: string) =>
  queryOptions({
    ...attachmentsQuery(),
    select: (page) => page.items.filter((a) => a.target === handover),
  });

export const useVerify = (h: Pick<Handover, 'id' | 'version'>) =>
  useCommand(
    (body: { decision: 'approve' | 'return'; reason?: string; exception?: string }, headers) =>
      unwrap(
        api.POST('/handovers/{id}/verify', {
          params: { path: { id: h.id }, header: { ...headers, ...ifMatch(h.version) } },
          body,
        }),
      ),
    { refresh: [custodyKeys.all, ['jobs']] },
  );

export type Delivery = RecordOf<'delivery'>;
export const deliveriesQuery = (state?: Delivery['state'], key?: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'deliveries', key ?? state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/deliveries', { params: { query: { state, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const custodyHeldQuery = () =>
  queryOptions({
    queryKey: [...custodyKeys.all, 'held'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/custodies', { params: { query: { state: 'held', limit: 200 } }, signal })),
  });
/** Verified return packets of a chain: a delivery can only be completed against one. */
export const returnPacketsQuery = (custody: string) =>
  queryOptions({
    queryKey: [...custodyKeys.all, custody, 'returns'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/handovers', { params: { query: { custody, state: 'verified', limit: 50 } }, signal })),
    retry: false,
  });

export interface NewDelivery {
  custody: string;
  job: string;
  method: Delivery['method'];
  location: string;
  recipient: string;
  planned: string;
}
export const useCreateDelivery = () =>
  useCommand(
    (body: NewDelivery, headers) => unwrap(api.POST('/deliveries', { params: { header: headers }, body })),
    {
      refresh: [custodyKeys.all],
    },
  );
export const useOutcome = (d: Pick<Delivery, 'id' | 'version'>) =>
  useCommand(
    (
      body: {
        event: 'reschedule' | 'fail' | 'complete';
        planned?: string;
        handover?: string;
        reason?: string;
      },
      headers,
    ) =>
      unwrap(
        api.POST('/deliveries/{id}/outcome', {
          params: { path: { id: d.id }, header: { ...headers, ...ifMatch(d.version) } },
          body,
        }),
      ),
    { refresh: [custodyKeys.all, ['jobs']] },
  );
