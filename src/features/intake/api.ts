import { queryOptions } from '@tanstack/react-query';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { api, unwrap } from '@/shared/api/client';
import { ifMatch, useCommand } from '@/shared/api/use-command';
import type { Answer, RiskKey } from './rules';

export interface Emergency {
  phone: string;
  name: string;
  vehicle: { make: string; model: string; model_year: number; plate: string };
  issue: string;
  address?: string;
  lat?: number;
  lon?: number;
  service_ids: string[];
  triage: Record<RiskKey, Answer> & { preference: 'onsite' | 'tow' | 'unknown' | 'na'; notes?: string };
}

/** The call is recorded; fees are never confirmed on the caller's behalf (the server enforces it too). */
export const useRecordEmergency = () =>
  useCommand(
    (body: Emergency, headers) =>
      unwrap(api.POST('/call-center/emergencies', { params: { header: headers }, body: body as never })),
    { refresh: [['requests']] },
  );

export const useVerifyContact = (request: string) =>
  useCommand(
    (body: { method: 'manual'; evidence: string }, headers) =>
      unwrap(
        api.POST('/requests/{id}/verify-contact', {
          params: { path: { id: request }, header: headers },
          body,
        }),
      ),
    { refresh: [['requests']] },
  );

export type Request = RecordOf<'request'>;
export type Triage = RecordOf<'triage'>;
export type RequestItem = RecordOf<'request_item'>;
export type JobHold = RecordOf<'job_hold'>;
export interface RequestFilters {
  state?: Request['state'];
  cursor?: string;
}

export const requestKeys = {
  all: ['requests'] as const,
  list: (f: RequestFilters, key?: string) => ['requests', 'list', key ?? f] as const,
  one: (id: string) => ['requests', id] as const,
};

export const requestsQuery = (query: RequestFilters, key?: string) =>
  queryOptions({
    queryKey: requestKeys.list(query, key),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/requests', { params: { query: { ...query, limit: 50 } }, signal })),
    refetchInterval: poll.queue,
  });

export const requestQuery = (id: string) =>
  queryOptions({
    queryKey: requestKeys.one(id),
    queryFn: ({ signal }) => unwrap(api.GET('/requests/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });

export const requestItemsQuery = (request: string) =>
  queryOptions({
    queryKey: ['requests', request, 'items'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/request-items', { params: { query: { request, limit: 100 } }, signal })),
  });

export const triageQuery = (request: string) =>
  queryOptions({
    queryKey: ['requests', request, 'triage'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/triages', { params: { query: { request, limit: 1 } }, signal })),
  });

/** Only Operations and Finance may read this; others never ask. It never carries restricted payment details. */
export const conversionQuery = (request: string) =>
  queryOptions({
    queryKey: ['requests', request, 'conversion'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/requests/{id}/conversion', { params: { path: { id: request } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

export const holdsQuery = (request: string) =>
  queryOptions({
    queryKey: ['requests', request, 'holds'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/job-holds', { params: { query: { request, limit: 50 } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });

type Versioned = Pick<Request, 'id' | 'version'>;
const on = (r: Versioned) => ({ path: { id: r.id } });
const guard = (r: Versioned, headers: { 'Idempotency-Key': string }) => ({
  ...headers,
  ...ifMatch(r.version),
});
const refresh = { refresh: [requestKeys.all, ['tasks']] };

export const useClassify = (r: Versioned) =>
  useCommand(
    (body: { district: string; hazard: boolean; service_ids: string[]; note: string }, headers) =>
      unwrap(api.POST('/requests/{id}/classify', { params: { ...on(r), header: guard(r, headers) }, body })),
    refresh,
  );

export const useTriage = (r: Versioned) =>
  useCommand(
    (body: { verification: 'required' | 'complete' | 'unneeded'; hazard: boolean; notes: string }, headers) =>
      unwrap(
        api.POST('/requests/{id}/triage', {
          params: { ...on(r), header: guard(r, headers) },
          body: body as never,
        }),
      ),
    refresh,
  );

export const useDecide = (r: Versioned) =>
  useCommand(
    (body: { decision: 'accept' | 'decline'; reason?: string }, headers) =>
      unwrap(api.POST('/requests/{id}/decide', { params: { ...on(r), header: guard(r, headers) }, body })),
    refresh,
  );

export const useCancelRequest = (r: Versioned) =>
  useCommand(
    (body: { reason: string }, headers) =>
      unwrap(api.POST('/requests/{id}/cancel', { params: { ...on(r), header: guard(r, headers) }, body })),
    refresh,
  );

export type FeeOffer = RecordOf<'fee_offer'>;
export type FeeComponent = RecordOf<'fee_component'>;
export interface Charge {
  description: string;
  amount: number;
  service?: string;
}

export const feeKeys = { all: ['fee-offers'] as const };

export const offersQuery = (request: string) =>
  queryOptions({
    queryKey: [...feeKeys.all, 'list', request] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/fee-offers', { params: { query: { request, limit: 100 } }, signal })),
    refetchInterval: poll.record,
  });

export const componentsQuery = (offer: string) =>
  queryOptions({
    queryKey: [...feeKeys.all, 'components', offer] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/fee-components', { params: { query: { offer, limit: 100 } }, signal })),
  });

export const usePropose = (request: string) =>
  useCommand(
    (
      body: {
        purpose: 'initial' | 'transport';
        distance_km?: number;
        fees: Charge[];
        deposit: number;
        policy: string;
      },
      headers,
    ) =>
      unwrap(
        api.POST('/requests/{id}/offers', {
          params: { path: { id: request }, header: headers },
          body: body as never,
        }),
      ),
    { refresh: [feeKeys.all, requestKeys.all] },
  );

export const usePublish = (offer: Pick<FeeOffer, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/fee-offers/{id}/publish', {
          params: { path: { id: offer.id }, header: { ...headers, ...ifMatch(offer.version) } },
        }),
      ),
    { refresh: [feeKeys.all, requestKeys.all] },
  );

export const useReview = (offer: Pick<FeeOffer, 'id' | 'version'>) =>
  useCommand(
    (
      body: { decision: 'approve' | 'return'; charges?: Charge[]; deposit?: number; reason?: string },
      headers,
    ) =>
      unwrap(
        api.POST('/fee-offers/{id}/review', {
          params: { path: { id: offer.id }, header: { ...headers, ...ifMatch(offer.version) } },
          body: body as never,
        }),
      ),
    { refresh: [feeKeys.all, requestKeys.all] },
  );

/** Converts the request into one job. Pressing it again leads to the same job: the server is idempotent. */
export const useConfirm = (r: Versioned) =>
  useCommand(
    (_: void, headers) =>
      unwrap(api.POST('/requests/{id}/confirm', { params: { ...on(r), header: guard(r, headers) } })),
    { refresh: [requestKeys.all, ['jobs']] },
  );

export type Appointment = RecordOf<'appointment'>;
export const appointmentKeys = { all: ['appointments'] as const };

export const appointmentsQuery = () =>
  queryOptions({
    queryKey: [...appointmentKeys.all, 'list'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/appointments', { params: { query: { limit: 500 } }, signal })),
    refetchInterval: poll.queue,
  });

export interface NewRequest {
  customer?: string;
  vehicle: string;
  service_ids: string[];
  issue: string;
  priority: 'emergency' | 'scheduled';
  method: 'roadside' | 'onsite' | 'pickup' | 'dropoff' | 'tow' | 'undecided';
  address?: string;
  lat?: number;
  lon?: number;
  preferred_at?: string;
}
export const useCreateRequest = () =>
  useCommand(
    (body: NewRequest, headers) =>
      unwrap(api.POST('/requests', { params: { header: headers }, body: body as never })),
    {
      refresh: [requestKeys.all],
    },
  );

export const useBookVisit = () =>
  useCommand(
    (
      input: {
        request: string;
        method: 'pickup' | 'dropoff' | 'onsite';
        requested: string;
        location: string;
      },
      headers,
    ) => {
      const { request, ...body } = input;
      return unwrap(
        api.POST('/requests/{id}/appointments', { params: { path: { id: request }, header: headers }, body }),
      );
    },
    { refresh: [appointmentKeys.all] },
  );

type Visit = Pick<Appointment, 'id' | 'version'>;
const visitHeaders = (a: Visit, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(a.version) });
export const useConfirmVisit = (a: Visit) =>
  useCommand(
    (body: { confirmed: string; assigned?: string }, headers) =>
      unwrap(
        api.POST('/appointments/{id}/confirm', {
          params: { path: { id: a.id }, header: visitHeaders(a, headers) },
          body,
        }),
      ),
    { refresh: [appointmentKeys.all] },
  );
export const useRescheduleVisit = (a: Visit) =>
  useCommand(
    (body: { requested: string; reason: string }, headers) =>
      unwrap(
        api.POST('/appointments/{id}/reschedule', {
          params: { path: { id: a.id }, header: visitHeaders(a, headers) },
          body,
        }),
      ),
    { refresh: [appointmentKeys.all] },
  );
export const useCompleteVisit = (a: Visit) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/appointments/{id}/complete', {
          params: { path: { id: a.id }, header: visitHeaders(a, headers) },
        }),
      ),
    { refresh: [appointmentKeys.all] },
  );
