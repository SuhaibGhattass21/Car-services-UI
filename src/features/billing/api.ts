import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, ifMatchOf, useCommand } from '@/shared/api/use-command';

export type Payment = RecordOf<'payment'>;
export const paymentKeys = { all: ['payments'] as const };

export const paymentsQuery = (state?: Payment['state']) =>
  queryOptions({
    queryKey: [...paymentKeys.all, 'list', state ?? null] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/payments', { params: { query: { state, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });

export interface NewPayment {
  request: string;
  method: 'cash' | 'instapay';
  amount: number;
  payer: string;
  transaction_ref?: string;
  proof?: string;
  received: string;
}
export const useRecordPayment = () =>
  useCommand(
    (body: NewPayment, headers) => unwrap(api.POST('/payments', { params: { header: headers }, body })),
    {
      refresh: [paymentKeys.all, ['requests']],
    },
  );

export const useVerifyPayment = (p: Pick<Payment, 'id' | 'version'>) =>
  useCommand(
    (body: { decision: 'verify' | 'reject'; reason?: string }, headers) =>
      unwrap(
        api.POST('/payments/{id}/verify', {
          params: { path: { id: p.id }, header: { ...headers, ...ifMatch(p.version) } },
          body,
        }),
      ),
    { refresh: [paymentKeys.all, ['requests']] },
  );

export type Invoice = RecordOf<'invoice'>;
export type InvoiceLine = RecordOf<'invoice_line'>;
export const invoiceKeys = { all: ['invoices'] as const };

export const invoicesQuery = (filters: { job?: string; state?: Invoice['state'] } = {}, key?: string) =>
  queryOptions({
    queryKey: [...invoiceKeys.all, 'list', key ?? JSON.stringify(filters)] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/invoices', { params: { query: { ...filters, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
  });
export const invoiceQuery = (id: string) =>
  queryOptions({
    queryKey: [...invoiceKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/invoices/{id}', { params: { path: { id } }, signal })),
  });
export const invoiceLinesQuery = (invoice?: string) =>
  queryOptions({
    queryKey: [...invoiceKeys.all, 'lines', invoice ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/invoice-lines', { params: { query: { invoice, limit: 500 } }, signal })),
  });
/** Customer-safe: reference, revision, lines as billed, paid and outstanding as the server worked them out. */
export const summaryQuery = (id: string) =>
  queryOptions({
    queryKey: [...invoiceKeys.all, id, 'summary'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/invoices/{id}/summary', { params: { path: { id } }, signal })),
  });
export const receiptQuery = (id: string) =>
  queryOptions({
    queryKey: [...invoiceKeys.all, id, 'receipt'] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/invoices/{id}/receipt', { params: { path: { id } }, signal })),
    retry: false,
  });

export const useCreateInvoice = (job: string, version: number | undefined) =>
  useCommand(
    (
      body: { previous?: string; source_lines: string[]; fee_components: string[]; reason?: string },
      headers,
    ) =>
      unwrap(
        api.POST('/jobs/{id}/invoices', {
          params: { path: { id: job }, header: { ...headers, ...ifMatchOf(version) } },
          body,
        }),
      ),
    { refresh: [invoiceKeys.all, ['records']] },
  );
export const useIssueInvoice = (i: Pick<Invoice, 'id' | 'version'>) =>
  useCommand(
    (_: void, headers) =>
      unwrap(
        api.POST('/invoices/{id}/issue', {
          params: { path: { id: i.id }, header: { ...headers, ...ifMatch(i.version) } },
        }),
      ),
    { refresh: [invoiceKeys.all, paymentKeys.all] },
  );

/** Charges a job may invoice: the lines of an accepted quotation and the components of an accepted offer. */
export const chargeSourcesQuery = (job: string) =>
  queryOptions({
    queryKey: ['invoices', 'sources', job] as const,
    queryFn: async ({ signal }) => {
      const { request } = await unwrap(api.GET('/jobs/{id}', { params: { path: { id: job } }, signal }));
      const quotes = await unwrap(
        api.GET('/quotations', { params: { query: { job, state: 'accepted', limit: 20 } }, signal }),
      );
      const lines = (
        await Promise.all(
          quotes.items.map((q) =>
            unwrap(api.GET('/quote-lines', { params: { query: { quote: q.id, limit: 200 } }, signal })),
          ),
        )
      ).flatMap((p) => p.items);
      const offers = await unwrap(
        api.GET('/fee-offers', { params: { query: { request, state: 'accepted', limit: 20 } }, signal }),
      );
      const components = (
        await Promise.all(
          offers.items.map((o) =>
            unwrap(api.GET('/fee-components', { params: { query: { offer: o.id, limit: 200 } }, signal })),
          ),
        )
      ).flatMap((p) => p.items);
      return { lines, components };
    },
    retry: false,
  });

export type Allocation = RecordOf<'allocation'>;
export interface Alloc {
  invoice_line?: string;
  component?: string;
  amount: number;
}

export const allocationsQuery = (payment: string) =>
  queryOptions({
    queryKey: [...paymentKeys.all, payment, 'allocations'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/allocations', { params: { query: { payment, limit: 200 } }, signal })),
    refetchInterval: poll.record,
  });

export const useAllocate = (p: Pick<Payment, 'id' | 'version'>) =>
  useCommand(
    (body: { allocations: Alloc[] }, headers) =>
      unwrap(
        api.POST('/payments/{id}/allocate', {
          params: { path: { id: p.id }, header: { ...headers, ...ifMatch(p.version) } },
          body,
        }),
      ),
    { refresh: [paymentKeys.all, invoiceKeys.all] },
  );

export type Adjustment = RecordOf<'adjustment'>;
export const adjustmentsQuery = (state?: Adjustment['state'], key?: string) =>
  queryOptions({
    queryKey: ['adjustments', 'list', key ?? state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/adjustments', { params: { query: { state, limit: 100 } }, signal })),
    refetchInterval: poll.queue,
    retry: false,
  });
export const adjustmentQuery = (id: string) =>
  queryOptions({
    queryKey: ['adjustments', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/adjustments/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
    retry: false,
  });
export const paymentOneQuery = (id: string) =>
  queryOptions({
    queryKey: [...paymentKeys.all, id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/payments/{id}', { params: { path: { id } }, signal })),
    retry: false,
  });

export interface NewAdjustment {
  kind: Adjustment['kind'];
  payment?: string;
  invoice?: string;
  amount: number;
  reason: string;
  destination?: string;
}
export const useRequestAdjustment = () =>
  useCommand(
    (body: NewAdjustment, headers) => unwrap(api.POST('/adjustments', { params: { header: headers }, body })),
    {
      refresh: [['adjustments']],
    },
  );
export const useApplyAdjustment = (a: Pick<Adjustment, 'id' | 'version'>) =>
  useCommand(
    (body: { proof?: string }, headers) =>
      unwrap(
        api.POST('/adjustments/{id}/apply', {
          params: { path: { id: a.id }, header: { ...headers, ...ifMatch(a.version) } },
          body,
        }),
      ),
    { refresh: [['adjustments'], paymentKeys.all, invoiceKeys.all] },
  );

export type CashBatch = RecordOf<'cash_batch'>;
export const cashBatchesQuery = (state?: CashBatch['state']) =>
  queryOptions({
    queryKey: ['cash-batches', state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/cash-batches', { params: { query: { state, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const useSettleBatch = (b: Pick<CashBatch, 'id' | 'version'>) =>
  useCommand(
    (body: { decision: 'settle' | 'dispute'; reason?: string }, headers) =>
      unwrap(
        api.POST('/cash-batches/{id}/settle', {
          params: { path: { id: b.id }, header: { ...headers, ...ifMatch(b.version) } },
          body,
        }),
      ),
    { refresh: [['cash-batches'], paymentKeys.all] },
  );

export type Expense = RecordOf<'expense'>;
export const expensesQuery = (state?: Expense['state'], key?: string) =>
  queryOptions({
    queryKey: ['expenses', 'list', key ?? state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/expenses', { params: { query: { state, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const expenseQuery = (id: string) =>
  queryOptions({
    queryKey: ['expenses', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/expenses/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });
export interface NewExpense {
  job?: string;
  provider?: string;
  payee: string;
  category: string;
  amount: number;
  incurred: string;
  due?: string;
  document?: string;
  evidence?: string;
}
export const useAddExpense = () =>
  useCommand(
    (body: NewExpense, headers) => unwrap(api.POST('/expenses', { params: { header: headers }, body })),
    { refresh: [['expenses']] },
  );
type E = Pick<Expense, 'id' | 'version'>;
const gx = (e: E, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(e.version) });
export const useApproveExpense = (e: E) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/expenses/{id}/approve', { params: { path: { id: e.id }, header: gx(e, h) } })),
    { refresh: [['expenses']] },
  );
export const useDisputeExpense = (e: E) =>
  useCommand(
    (body: { reason: string }, h) =>
      unwrap(api.POST('/expenses/{id}/dispute', { params: { path: { id: e.id }, header: gx(e, h) }, body })),
    { refresh: [['expenses']] },
  );
export const useVoidExpense = (e: E) =>
  useCommand(
    (body: { reason: string }, h) =>
      unwrap(api.POST('/expenses/{id}/void', { params: { path: { id: e.id }, header: gx(e, h) }, body })),
    { refresh: [['expenses']] },
  );

export type Settlement = RecordOf<'settlement'>;
export const settlementsQuery = (state?: Settlement['state'], key?: string) =>
  queryOptions({
    queryKey: ['settlements', 'list', key ?? state ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/settlements', { params: { query: { state, limit: 200 } }, signal })),
    refetchInterval: poll.queue,
  });
export const settlementQuery = (id: string) =>
  queryOptions({
    queryKey: ['settlements', id] as const,
    queryFn: ({ signal }) => unwrap(api.GET('/settlements/{id}', { params: { path: { id } }, signal })),
    refetchInterval: poll.record,
  });
export const approvedExpensesQuery = (provider?: string) =>
  queryOptions({
    queryKey: ['expenses', 'approved', provider ?? 'all'] as const,
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/expenses', { params: { query: { state: 'approved', provider, limit: 200 } }, signal }),
      ),
    retry: false,
  });
export const terms = (provider: string) =>
  queryOptions({
    queryKey: ['providers', provider, 'commercial'] as const,
    queryFn: ({ signal }) =>
      unwrap(api.GET('/providers/{id}/commercial', { params: { path: { id: provider } }, signal })),
    retry: false,
  });

export interface NewSettlement {
  provider?: string;
  payee: string;
  amount: number;
  method: string;
  reference: string;
  items?: { expense: string; amount: number }[];
}
export const useAddSettlement = () =>
  useCommand(
    (body: NewSettlement, headers) => unwrap(api.POST('/settlements', { params: { header: headers }, body })),
    { refresh: [['settlements']] },
  );
type S = Pick<Settlement, 'id' | 'version'>;
const gs = (s: S, h: { 'Idempotency-Key': string }) => ({ ...h, ...ifMatch(s.version) });
export const useApproveSettlement = (s: S) =>
  useCommand(
    (_: void, h) =>
      unwrap(api.POST('/settlements/{id}/approve', { params: { path: { id: s.id }, header: gs(s, h) } })),
    { refresh: [['settlements']] },
  );
export const usePaySettlement = (s: S) =>
  useCommand(
    (body: { proof: string; paid_at: string }, h) =>
      unwrap(api.POST('/settlements/{id}/pay', { params: { path: { id: s.id }, header: gs(s, h) }, body })),
    { refresh: [['settlements'], ['expenses']] },
  );
export const useReverseSettlement = (s: S) =>
  useCommand(
    (body: { exception_id: string; proof: string; reason: string }, h) =>
      unwrap(
        api.POST('/settlements/{id}/reverse', { params: { path: { id: s.id }, header: gs(s, h) }, body }),
      ),
    { refresh: [['settlements'], ['expenses']] },
  );
