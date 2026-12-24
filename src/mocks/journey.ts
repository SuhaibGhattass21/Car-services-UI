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
  // The tow-in journey: a second work order (the corrective one), a second linked job and the car's chain.
  work2: uuid(50_020),
  report2: uuid(50_021),
  jobB: uuid(50_022),
  invoiceB: uuid(50_023),
  invoiceLineB: uuid(50_024),
  paymentB: uuid(50_025),
  custody: uuid(50_026),
  pickup: uuid(50_027),
  returnPacket: uuid(50_028),
  delivery: uuid(50_029),
};
const ids = journeyIds;
interface State {
  payment: 'pending' | 'verified';
  report: 'none' | 'draft' | 'pass' | 'fail';
  invoice: 'none' | 'draft' | 'issued' | 'settled';
  job: 'ready' | 'released' | 'closed';
  report2: 'none' | 'draft' | 'pass';
  jobB: 'ready' | 'closed';
  invoiceB: 'issued' | 'settled';
  pickup: 'draft' | 'pending' | 'verified';
  returned: 'pending' | 'verified';
  delivery: 'planned' | 'completed';
}
const fresh = (): State => ({
  payment: 'pending',
  report: 'none',
  invoice: 'none',
  job: 'ready',
  report2: 'none',
  jobB: 'ready',
  invoiceB: 'issued',
  pickup: 'draft',
  returned: 'pending',
  delivery: 'planned',
});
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
const paymentB = () => ({
  ...payment(),
  id: ids.paymentB,
  job: ids.jobB,
  amount: 80_000,
  transaction_ref: 'IP-B-1',
  state: 'verified',
});
const jobB = () => ({
  ...job(),
  id: ids.jobB,
  ref: 'JOB-2026-000502',
  state: read().jobB,
  custody: ids.custody,
  ...(read().jobB === 'closed' ? { closed_at: '2026-12-23T10:00:00Z' } : {}),
});
const invoiceB = () => ({
  ...invoice(),
  id: ids.invoiceB,
  ref: 'INV-0502',
  job: ids.jobB,
  total: 80_000,
  state: read().invoiceB,
  issued: '2026-12-22T09:00:00Z',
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
  guarded('get', 'work-orders/:id', ({ params }) => {
    if (params.id === ids.work2)
      return HttpResponse.json({
        ...work(),
        id: ids.work2,
        ref: 'WO-0502',
        scope: 'Corrective: brake pedal',
        failed_qc: ids.report,
      });
    return params.id === ids.work ? HttpResponse.json(work()) : undefined;
  }),
  guarded('get', 'payments', ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({
      items: [
        ...(!state || state === read().payment ? [payment()] : []),
        ...(!state || state === 'verified' ? [paymentB()] : []),
      ],
      next_cursor: null,
    });
  }),
  guarded('post', 'payments/:id/verify', ({ params }) => {
    if (params.id !== ids.payment) return undefined;
    move({ payment: 'verified' });
    return receipt(ids.payment);
  }),
  guarded('post', 'payments/:id/allocate', ({ params }) => {
    if (params.id === ids.paymentB) {
      move({ invoiceB: 'settled' });
      return receipt(ids.paymentB);
    }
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
    if (w === ids.work2) {
      const r2 = read().report2;
      return HttpResponse.json({
        items: r2 === 'none' ? [] : [{ ...report(), id: ids.report2, work: ids.work2, result: r2 }],
        next_cursor: null,
      });
    }
    if (w && w !== ids.work) return undefined;
    return HttpResponse.json({ items: has ? [report()] : [], next_cursor: null });
  }),
  guarded('post', 'work-orders/:id/qc', ({ params }) => {
    if (params.id === ids.work2) {
      move({ report2: 'draft' });
      return receipt(ids.report2);
    }
    if (params.id !== ids.work) return undefined;
    move({ report: 'draft' });
    return receipt(ids.report);
  }),
  guarded('post', 'qc-reports/:id/decide', async ({ params, request }) => {
    if (params.id !== ids.report && params.id !== ids.report2) return undefined;
    const { result } = (await request.json()) as { result: 'pass' | 'fail' | 'conditional' };
    if (params.id === ids.report2) move({ report2: result === 'pass' ? 'pass' : 'draft' });
    else move({ report: result === 'pass' ? 'pass' : 'fail' });
    return receipt(String(params.id));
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
    if (j === ids.jobB) return HttpResponse.json({ items: [invoiceB()], next_cursor: null });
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
  guarded('get', 'invoice-lines', ({ request }) => {
    const inv = new URL(request.url).searchParams.get('invoice');
    const lineB = {
      ...invoiceLine(),
      id: ids.invoiceLineB,
      invoice: ids.invoiceB,
      description: 'Tow pickup',
      total: 80_000,
      price: 80_000,
    };
    const mine = read().invoice === 'none' ? [] : [invoiceLine()];
    return HttpResponse.json({
      items: inv === ids.invoiceB ? [lineB] : inv ? mine : [...mine, lineB],
      next_cursor: null,
    });
  }),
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
      ...(s.report === 'pass' || s.report2 === 'pass' ? [] : ['qc_not_passed:Quality']),
      ...(s.invoice === 'settled' ? [] : ['invoice_unsettled:Finance']),
    ];
    if (blockers.length) return refuse(...blockers);
    move({ job: 'closed' });
    return receipt(ids.job);
  }),

  // The tow-in journey: a second linked job on the same car, and the chain, packets and delivery of that car.
  guarded('get', 'jobs/:id', ({ params }) =>
    params.id === ids.jobB ? HttpResponse.json(jobB()) : undefined,
  ),
  guarded('get', 'jobs', ({ request }) =>
    new URL(request.url).searchParams.get('custody') === ids.custody
      ? HttpResponse.json({ items: [{ ...job(), custody: ids.custody }, jobB()], next_cursor: null })
      : undefined,
  ),
  guarded('post', 'jobs/:id/close', ({ params }) => {
    if (params.id !== ids.jobB) return undefined;
    if (read().invoiceB !== 'settled') return refuse('invoice_unsettled:Finance');
    move({ jobB: 'closed' });
    return receipt(ids.jobB);
  }),
  guarded('get', 'invoices/:id/summary', ({ params }) => {
    if (params.id !== ids.invoiceB) return undefined;
    const i = invoiceB();
    const paid = i.state === 'settled';
    return HttpResponse.json({
      id: i.id,
      ref: i.ref,
      job: i.job,
      revision: 1,
      issued: i.issued,
      currency: 'EGP',
      discount: 0,
      taxes: 0,
      total: 80_000,
      state: i.state,
      paid: paid ? 80_000 : 0,
      outstanding: paid ? 0 : 80_000,
      lines: [
        {
          id: ids.invoiceLineB,
          description: 'Towing and storage-free pickup',
          qty: 1,
          price: 80_000,
          discount: 0,
          total: 80_000,
        },
      ],
    });
  }),
  guarded('get', 'invoices/:id', ({ params }) =>
    params.id === ids.invoiceB ? HttpResponse.json(invoiceB()) : undefined,
  ),
  guarded('get', 'custodies/:id/release-check', ({ params }) => {
    if (params.id !== ids.custody) return undefined;
    return HttpResponse.json(
      read().invoiceB === 'settled'
        ? { allowed: true, blockers: [], jobs: [] }
        : { allowed: false, blockers: ['job_unsettled:Finance'], jobs: [ids.jobB] },
    );
  }),
  guarded('get', 'custodies/:id', ({ params }) =>
    params.id === ids.custody
      ? HttpResponse.json({
          ...stamp,
          id: ids.custody,
          vehicle: uuid(700),
          opened: '2026-12-20T08:00:00Z',
          state: read().returned === 'verified' ? 'returned' : 'held',
        })
      : undefined,
  ),
  guarded('get', 'legs', () => HttpResponse.json({ items: [], next_cursor: null })),
  guarded('get', 'handovers/:id/packet', ({ params }) => {
    const h = handoverFor(String(params.id));
    return h
      ? HttpResponse.json({
          id: h.id,
          state: h.state,
          kind: h.kind,
          location: h.location,
          captured: h.captured,
          pin_at: h.pin_at,
          digest: h.digest,
        })
      : undefined;
  }),
  guarded('get', 'handovers/:id', ({ params }) => {
    const h = handoverFor(String(params.id));
    return h ? HttpResponse.json(h) : undefined;
  }),
  guarded('get', 'handovers', ({ request }) => {
    const q = new URL(request.url).searchParams;
    if (q.get('custody') !== ids.custody && q.get('state') !== 'pending') return undefined;
    const all = [handoverFor(ids.pickup)!, handoverFor(ids.returnPacket)!];
    return HttpResponse.json({
      items: all.filter(
        (h) =>
          (!q.get('state') || h.state === q.get('state')) &&
          (!q.get('custody') || h.custody === q.get('custody')),
      ),
      next_cursor: null,
    });
  }),
  guarded('get', 'signatures', ({ request }) => {
    const h = new URL(request.url).searchParams.get('handover');
    if (h !== ids.pickup && h !== ids.returnPacket) return undefined;
    const digest = handoverFor(h)!.digest;
    return HttpResponse.json({
      items: ['customer', 'field'].map((c, i) => ({
        ...stamp,
        id: uuid(50_040 + i),
        handover: h,
        party: 'x',
        capacity: c,
        proof: uuid(1),
        digest,
        signed_at: '2026-12-22T09:05:00Z',
      })),
      next_cursor: null,
    });
  }),
  guarded('post', 'handovers/:id/submit', ({ params }) => {
    if (params.id !== ids.pickup) return undefined;
    move({ pickup: 'pending' });
    return receipt(ids.pickup);
  }),
  guarded('post', 'handovers/:id/verify', async ({ params, request }) => {
    const { decision } = (await request.json()) as { decision: string };
    if (params.id === ids.pickup) {
      move({ pickup: decision === 'approve' ? 'verified' : 'draft' });
      return receipt(ids.pickup);
    }
    if (params.id !== ids.returnPacket) return undefined;
    if (decision === 'approve' && read().invoiceB !== 'settled') return refuse('job_unsettled:Finance');
    move({ returned: decision === 'approve' ? 'verified' : 'pending' });
    return receipt(ids.returnPacket);
  }),
  guarded('get', 'deliveries', () => HttpResponse.json({ items: [deliveryRecord()], next_cursor: null })),
  guarded('post', 'deliveries/:id/outcome', ({ params }) => {
    if (params.id !== ids.delivery) return undefined;
    if (read().returned !== 'verified') return refuse('return_not_verified:Operations');
    move({ delivery: 'completed' });
    return receipt(ids.delivery);
  }),
];

function handoverFor(id: string) {
  const s = read();
  const base = {
    ...stamp,
    custody: ids.custody,
    job: ids.job,
    from_party: 'Karim Adel',
    to_party: 'Driver Samir',
    location: 'Smouha',
    captured: '2026-12-20T09:00:00Z',
  };
  if (id === ids.pickup)
    return {
      ...base,
      id,
      kind: 'pickup',
      state: s.pickup,
      digest: s.pickup === 'draft' ? undefined : '1234abcd5678ef90',
      pin_at: undefined as string | undefined,
    };
  if (id === ids.returnPacket)
    return {
      ...base,
      id,
      kind: 'return',
      state: s.returned === 'verified' ? 'verified' : 'pending',
      digest: 'beef0000cafe1111',
      pin_at: '2026-12-23T09:00:00Z',
      captured: '2026-12-23T09:00:00Z',
    };
  return undefined;
}
const deliveryRecord = () => ({
  ...stamp,
  id: ids.delivery,
  custody: ids.custody,
  job: ids.job,
  method: 'home',
  location: 'Smouha, Alexandria',
  recipient: 'Karim Adel',
  planned: '2026-12-24T10:00:00Z',
  state: read().delivery,
  ...(read().delivery === 'completed' ? { return_event: ids.returnPacket } : {}),
});
