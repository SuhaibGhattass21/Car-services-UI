import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

export type Quotation = RecordOf<'quotation'>;
export type QuoteLine = RecordOf<'quote_line'>;
export const quoteKeys = { all: ['quotations'] as const };

export const quotationsQuery = (filters: { job?: string; state?: Quotation['state'] } = {}, key?: string) =>
  queryOptions({
    queryKey: [...quoteKeys.all, 'list', key ?? JSON.stringify(filters)] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/quotations', { params: { query: { ...filters, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });

/** The full quotation, cost basis and company fee included. Only a Finance session asks for it (R-11). */
export const quotationQuery = (id: string) =>
  queryOptions({
    queryKey: [...quoteKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/quotations/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });

export const quoteLinesQuery = (quote: string) =>
  queryOptions({
    queryKey: [...quoteKeys.all, quote, 'lines'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/quote-lines', { params: { query: { quote, limit: 200 } }, signal })),
  });

export const estimatesQuery = (job: string) =>
  queryOptions({
    queryKey: ['jobs', job, 'estimates'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs/{id}/estimates', { params: { path: { id: job } }, signal })),
    retry: false,
  });

export const sourcingQuery = (job: string) =>
  queryOptions({
    queryKey: ['jobs', job, 'sourcing'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs/{id}/sourcing', { params: { path: { id: job } }, signal })),
    retry: false,
  });

export interface LineInput {
  work: string;
  part?: string;
  kind: 'labor' | 'part' | 'transport' | 'service' | 'fee';
  description: string;
  qty: number;
  unit: string;
  cost: number;
  selling: number;
  discount: number;
  fee: number;
  brand?: string;
  condition?: string;
  warranty?: string;
}
export interface NewQuote {
  kind: Quotation['kind'];
  previous?: string;
  offer?: string;
  policy: string;
  terms: string;
  expires: string;
  deposit: number;
  lines: LineInput[];
}
export const useCreateQuote = (job: string, version: number | undefined) =>
  useCommand(
    (body: NewQuote, headers) =>
      unwrap(
        api.POST('/jobs/{id}/quotes', {
          params: { path: { id: job }, header: { ...headers, ...ifMatchOf(version) } },
          body: body as never,
        }),
      ),
    {
      refresh: [quoteKeys.all],
    },
  );

export const useSendInputs = (job: string, version: number | undefined) =>
  useCommand(
    (body: { work: string; diagnosis?: string; supplier_offers?: string[] }, headers) =>
      unwrap(
        api.POST('/jobs/{id}/estimate-inputs', {
          params: { path: { id: job }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    {
      refresh: [
        ['jobs', job, 'estimates'],
        ['jobs', job, 'sourcing'],
      ],
    },
  );

export type Revision = Pick<Quotation, 'id' | 'ref' | 'revision' | 'kind' | 'state' | 'expires'>;

/** Revisions of a job's quotation with only what routing needs: no cost, no margin (R-11). Polled so the customer's answer shows as it arrives. */
export const revisionsQuery = (job: string) =>
  queryOptions({
    queryKey: [...quoteKeys.all, 'revisions', job] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/jobs/{id}/quote-revisions', { params: { path: { id: job } }, signal })),
    refetchInterval: poll.record,
  });

type Q = { id: string; version: number };
const guard = (q: Q, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(q.version) });
const refresh = { refresh: [quoteKeys.all] };

export const useSubmitQuote = (q: Q) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/quotations/{id}/submit', { params: { path: { id: q.id }, header: guard(q, h) } })),
    refresh,
  );
export const useReviewQuote = (q: Q) =>
  useCommand(
    (body: { decision: 'approve' | 'return'; reason?: string }, h) =>
      unwrap(
        api.POST('/quotations/{id}/review', { params: { path: { id: q.id }, header: guard(q, h) }, body }),
      ),
    refresh,
  );
export const useDiscountQuote = (q: Q) =>
  useCommand(
    (body: { amount: number; reason: string }, h) =>
      unwrap(
        api.POST('/quotations/{id}/discount', { params: { path: { id: q.id }, header: guard(q, h) }, body }),
      ),
    refresh,
  );
export const usePublishQuote = (q: Q) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/quotations/{id}/publish', { params: { path: { id: q.id }, header: guard(q, h) } })),
    refresh,
  );
export const useInvalidateQuote = (q: Q) =>
  useCommand(
    (body: { reason: string }, h) =>
      unwrap(
        api.POST('/quotations/{id}/invalidate', {
          params: { path: { id: q.id }, header: guard(q, h) },
          body,
        }),
      ),
    refresh,
  );
export const useExpireQuote = (q: Q) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/quotations/{id}/expire', { params: { path: { id: q.id }, header: guard(q, h) } })),
    refresh,
  );

/** The labour price a diagnosis proposed. Technical and Finance only. */
export const laborQuery = (diagnosis: string) =>
  queryOptions({
    queryKey: ['diagnoses', diagnosis, 'cost'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/diagnoses/{id}/cost', { params: { path: { id: diagnosis } }, signal })),
    retry: false,
  });
