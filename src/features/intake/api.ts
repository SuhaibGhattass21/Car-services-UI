import { queryOptions } from '@tanstack/react-query';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { api, unwrap } from '@/shared/api/client';
import { useCommand } from '@/shared/api/use-command';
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
