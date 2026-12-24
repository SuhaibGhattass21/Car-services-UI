import { http, HttpResponse, type RequestHandler } from 'msw';

/**
 * One job in memory for the roadside journey test. Active only for a browser that carries the `mock-journey`
 * cookie, so every other test keeps the plain fixtures. The state lives in sessionStorage: a page load in the
 * browser build starts the worker again, and the journey moves across pages.
 */
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const journeyIds = {
  job: uuid(50_001),
  request: uuid(50_002),
  work: uuid(50_003),
  payment: uuid(50_004),
  report: uuid(50_005),
  quote: uuid(50_006),
  quoteLine: uuid(50_007),
  invoice: uuid(50_008),
  invoiceLine: uuid(50_009),
  corrective: uuid(50_010),
  task: uuid(50_011),
};
const ids = journeyIds;
interface State {
  payment: 'pending' | 'verified';
  report: 'none' | 'draft' | 'pass' | 'fail';
  invoice: 'none' | 'draft' | 'issued' | 'settled';
  job: 'ready' | 'released' | 'closed';
}
const fresh = (): State => ({ payment: 'pending', report: 'none', invoice: 'none', job: 'ready' });
let memory = fresh();
const KEY = 'mock-journey-state';
const read = (): State => {
  if (typeof sessionStorage === 'undefined') return memory;
  try {
    return { ...fresh(), ...(JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Partial<State>) };
  } catch {
    return fresh();
  }
};
const write = (s: State) => {
  memory = s;
  if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(KEY, JSON.stringify(s));
};
const move = (patch: Partial<State>) => write({ ...read(), ...patch });
export const resetJourney = () => write(fresh());

const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
const refuse = (...errors: string[]) =>
  HttpResponse.json({ code: 'blocked', message: 'x', errors }, { status: 422 });
const price = 150_000;

const job = () => ({
  ...stamp,
  id: ids.job,
  ref: 'JOB-2026-000501',
  request: ids.request,
  vehicle: uuid(700),
  coordinator: uuid(200),
  state: read().job,
  ...(read().job === 'closed' ? { closed_at: '2026-12-22T10:00:00Z' } : {}),
});
const work = () => ({
  ...stamp,
  id: ids.work,
  ref: 'WO-0501',
  job: ids.job,
  scope: 'Replace front brake pads',
  state: 'completed',
  workshop: uuid(800),
});
const payment = () => ({
  ...stamp,
  id: ids.payment,
  request: ids.request,
  job: ids.job,
  method: 'cash',
  amount: price,
  currency: 'EGP',
  payer: 'Karim Adel',
  received: '2026-12-20T09:00:00Z',
  state: read().payment,
});
const report = () => ({
  ...stamp,
  id: ids.report,
  work: ids.work,
  form: uuid(1),
  method: 'physical',
  reviewer: uuid(200),
  findings: '',
  critical: false,
  result: read().report === 'draft' || read().report === 'none' ? 'draft' : read().report,
});
const invoice = () => ({
  ...stamp,
  id: ids.invoice,
  ref: 'INV-0501',
  revision: 1,
  job: ids.job,
  currency: 'EGP',
  discount: 0,
  taxes: 0,
  total: price,
  state: read().invoice,
  ...(read().invoice === 'issued' || read().invoice === 'settled' ? { issued: '2026-12-21T09:00:00Z' } : {}),
});
const invoiceLine = () => ({
  ...stamp,
  id: ids.invoiceLine,
  invoice: ids.invoice,
  quote_line: ids.quoteLine,
  description: 'Front brake pads',
  qty: 1,
  price,
  discount: 0,
  total: price,
});

const on = (cookies: Record<string, string>) => cookies['mock-journey'] === '1';
const only = (h: RequestHandler) => h;
type Ctx = {
  cookies: Record<string, string>;
  request: Request;
  params: Record<string, string | readonly string[] | undefined>;
};
const guarded = (
  method: 'get' | 'post',
  path: string,
  run: (c: Ctx) => Response | undefined | Promise<Response | undefined>,
) => only(http[method](`*/api/v1/${path}`, (c) => (on(c.cookies) ? run(c as unknown as Ctx) : undefined)));

export const journeyMock: RequestHandler[] = [
  guarded('get', 'jobs/:id', ({ params }) => (params.id === ids.job ? HttpResponse.json(job()) : undefined)),
  guarded('get', 'work-orders', ({ request }) => {
    const q = new URL(request.url).searchParams;
    if (q.get('job') === ids.job || q.get('state') === 'completed')
      return HttpResponse.json({ items: [work()], next_cursor: null });
    return undefined;
  }),
  guarded('get', 'work-orders/:id', ({ params }) =>
    params.id === ids.work ? HttpResponse.json(work()) : undefined,
  ),
  guarded('get', 'payments', ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({
      items: !state || state === read().payment ? [payment()] : [],
      next_cursor: null,
    });
  }),
  guarded('post', 'payments/:id/verify', ({ params }) => {
    if (params.id !== ids.payment) return undefined;
    move({ payment: 'verified' });
    return receipt(ids.payment);
  }),
  guarded('post', 'payments/:id/allocate', ({ params }) => {
    if (params.id !== ids.payment) return undefined;
    if (read().payment !== 'verified') return refuse('payment_not_verified:Finance');
    if (read().invoice !== 'issued') return refuse('invoice_not_issued:Finance');
    move({ invoice: 'settled' });
    return receipt(ids.payment);
  }),
  guarded('get', 'allocations', () => HttpResponse.json({ items: [], next_cursor: null })),
  guarded('get', 'qc-reports', ({ request }) => {
    const w = new URL(request.url).searchParams.get('work');
    const has = read().report !== 'none';
    if (w && w !== ids.work) return undefined;
    return HttpResponse.json({ items: has ? [report()] : [], next_cursor: null });
  }),
  guarded('post', 'work-orders/:id/qc', ({ params }) => {
    if (params.id !== ids.work) return undefined;
    move({ report: 'draft' });
    return receipt(ids.report);
  }),
  guarded('post', 'qc-reports/:id/decide', async ({ params, request }) => {
    if (params.id !== ids.report) return undefined;
    const { result } = (await request.json()) as { result: 'pass' | 'fail' | 'conditional' };
    move({ report: result === 'pass' ? 'pass' : 'fail' });
    return receipt(ids.report);
  }),
  guarded('post', 'qc-reports/:id/route', ({ params }) =>
    params.id === ids.report
      ? HttpResponse.json({ corrective_work: ids.corrective, task: ids.task })
      : undefined,
  ),
  guarded('get', 'quotations', ({ request }) =>
    new URL(request.url).searchParams.get('job') === ids.job
      ? HttpResponse.json({
          items: [{ ...stamp, id: ids.quote, job: ids.job, state: 'accepted' }],
          next_cursor: null,
        })
      : undefined,
  ),
  guarded('get', 'quote-lines', ({ request }) =>
    new URL(request.url).searchParams.get('quote') === ids.quote
      ? HttpResponse.json({
          items: [
            {
              ...stamp,
              id: ids.quoteLine,
              quote: ids.quote,
              description: 'Front brake pads',
              selling: price,
            },
          ],
          next_cursor: null,
        })
      : undefined,
  ),
  guarded('get', 'fee-offers', () => HttpResponse.json({ items: [], next_cursor: null })),
  guarded('get', 'invoices', ({ request }) => {
    const j = new URL(request.url).searchParams.get('job');
    if (j && j !== ids.job) return undefined;
    return HttpResponse.json({ items: read().invoice === 'none' ? [] : [invoice()], next_cursor: null });
  }),
  guarded('get', 'invoices/:id/summary', ({ params }) => {
    if (params.id !== ids.invoice) return undefined;
    const i = invoice();
    return HttpResponse.json({
      id: i.id,
      ref: i.ref,
      job: i.job,
      revision: 1,
      issued: i.issued,
      currency: 'EGP',
      discount: 0,
      taxes: 0,
      total: price,
      state: i.state,
      paid: i.state === 'settled' ? price : 0,
      outstanding: i.state === 'settled' ? 0 : price,
      lines: [
        { id: ids.invoiceLine, description: 'Front brake pads', qty: 1, price, discount: 0, total: price },
      ],
    });
  }),
  guarded('get', 'invoices/:id', ({ params }) =>
    params.id === ids.invoice ? HttpResponse.json(invoice()) : undefined,
  ),
  guarded('get', 'invoice-lines', () =>
    HttpResponse.json({ items: read().invoice === 'none' ? [] : [invoiceLine()], next_cursor: null }),
  ),
  guarded('post', 'jobs/:id/invoices', ({ params }) => {
    if (params.id !== ids.job) return undefined;
    move({ invoice: 'draft' });
    return receipt(ids.invoice);
  }),
  guarded('post', 'invoices/:id/issue', ({ params }) => {
    if (params.id !== ids.invoice) return undefined;
    move({ invoice: 'issued' });
    return receipt(ids.invoice);
  }),
  guarded('post', 'jobs/:id/release', ({ params }) => {
    if (params.id !== ids.job) return undefined;
    move({ job: 'released' });
    return receipt(ids.job);
  }),
  guarded('post', 'jobs/:id/close', ({ params }) => {
    if (params.id !== ids.job) return undefined;
    const s = read();
    const blockers = [
      ...(s.report === 'pass' ? [] : ['qc_not_passed:Quality']),
      ...(s.invoice === 'settled' ? [] : ['invoice_unsettled:Finance']),
    ];
    if (blockers.length) return refuse(...blockers);
    move({ job: 'closed' });
    return receipt(ids.job);
  }),
];
