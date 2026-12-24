import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const payment = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(17_000 + n),
  request: uuid(10_004),
  method: 'instapay',
  amount: 10_000,
  currency: 'EGP',
  payer: 'Karim Adel',
  transaction_ref: `IP-${1000 + n}`,
  proof: uuid(18_000 + n),
  received: '2026-12-20T09:00:00Z',
  state: 'pending',
  ...over,
});
export const paymentIds = {
  plain: uuid(17_001),
  repeatedA: uuid(17_002),
  repeatedB: uuid(17_003),
  verified: uuid(17_004),
};
const all = [
  payment(1),
  payment(2, { transaction_ref: 'IP-SAME' }),
  payment(3, { transaction_ref: 'ip-same ' }),
  payment(4, {
    state: 'verified',
    method: 'cash',
    transaction_ref: undefined,
    proof: undefined,
    job: uuid(20_001),
  }),
];
export const invoiceIds = { draft: uuid(41_001), issued: uuid(41_002), revised: uuid(41_003) };
const invoice = (id: string, over: Record<string, unknown> = {}) => ({
  issued: undefined as string | undefined,
  ...stamp,
  id,
  ref: `INV-${id.slice(-4)}`,
  revision: 1,
  job: uuid(20_001),
  currency: 'EGP',
  discount: 0,
  taxes: 0,
  total: 150_000,
  state: 'draft',
  ...over,
});
const invoices = [
  invoice(invoiceIds.draft),
  invoice(invoiceIds.issued, { state: 'issued', issued: '2026-12-21T09:00:00Z' }),
  invoice(invoiceIds.revised, {
    state: 'issued',
    revision: 2,
    previous: invoiceIds.issued,
    discount: 10_000,
    total: 140_000,
    issued: '2026-12-22T09:00:00Z',
  }),
];
const invLine = (n: number, inv: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(42_000 + n),
  invoice: inv,
  description: `Line ${n}`,
  qty: 1,
  price: 100_000,
  discount: 0,
  total: 100_000,
  ...over,
});
const invLines = [
  invLine(1, invoiceIds.issued, { quote_line: uuid(9_001), total: 100_000 }),
  invLine(2, invoiceIds.issued, { component: uuid(9_002), description: 'Call-out', total: 50_000 }),
  invLine(3, invoiceIds.revised, { quote_line: uuid(9_001), total: 90_000 }),
  invLine(4, invoiceIds.revised, { component: uuid(9_002), description: 'Call-out', total: 50_000 }),
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
const alloc = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(43_000 + n),
  payment: paymentIds.verified,
  amount: 20_000,
  ...over,
});
export const allocationsFixture = [
  alloc(1, { component: uuid(9_002) }),
  alloc(2, { invoice_line: uuid(42_001), reversed_by: uuid(43_003) }),
  alloc(3, { invoice_line: uuid(42_001), amount: -20_000 }),
];
export const adjustmentIds = { requested: uuid(44_001), approved: uuid(44_002), slow: uuid(44_003) };
const adjustment = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  payment: uuid(17_004),
  kind: 'refund',
  amount: 25_000,
  reason: 'Service not done',
  destination: 'The InstaPay account it came from',
  state: 'requested',
  ...over,
});
const adjustments = [
  adjustment(adjustmentIds.requested),
  adjustment(adjustmentIds.approved, { state: 'approved' }),
  adjustment(adjustmentIds.slow, {
    state: 'approved',
    invoice: invoiceIds.issued,
    payment: undefined,
    kind: 'credit',
  }),
];
export const batchIds = { clean: uuid(45_001), short: uuid(45_002) };
const batch = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  agent: uuid(205),
  day: '2026-12-22',
  expected: 300_000,
  actual: 300_000,
  variance: 0,
  state: 'submitted',
  ...over,
});
const batches = [
  batch(batchIds.clean),
  batch(batchIds.short, {
    agent: uuid(206),
    expected: 200_000,
    actual: 190_000,
    variance: -10_000,
    reason: 'One note was torn',
  }),
  batch(uuid(45_003), { state: 'settled' }),
];
export const expenseIds = { draft: uuid(46_001), approved: uuid(46_002), company: uuid(46_003) };
const expense = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  job: uuid(20_001),
  payee: 'Delta Garage',
  category: uuid(9_300),
  amount: 120_000,
  incurred: '2026-12-20',
  document: 'INV 77',
  state: 'draft',
  ...over,
});
const expenses = [
  expense(expenseIds.draft),
  expense(expenseIds.approved, { state: 'approved', payee: 'Alex Parts', document: 'A-1' }),
  expense(expenseIds.company, { job: undefined, payee: 'Cleaning Co', document: undefined, state: 'draft' }),
];
export const settlementIds = { pending: uuid(47_001), approved: uuid(47_002), paid: uuid(47_003) };
const settlement = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  provider: uuid(31_002),
  payee: 'Alex Parts',
  amount: 60_000,
  method: 'bank',
  reference: `S-${id.slice(-4)}`,
  state: 'pending',
  ...over,
});
const settlements = [
  settlement(settlementIds.pending),
  settlement(settlementIds.approved, { state: 'approved' }),
  settlement(settlementIds.paid, { state: 'paid', paid_at: '2026-12-21T09:00:00Z' }),
];
export const billingMock = [
  http.get('*/api/v1/settlements/:id', ({ params }) => {
    const x = settlements.find((y) => y.id === params.id);
    return x ? HttpResponse.json(x) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/settlements', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: settlements.filter((x) => !st || x.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/settlements/:id/approve', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/settlements/:id/pay', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/settlements/:id/reverse', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/settlements', () => receipt(uuid(47_900))),
  http.get('*/api/v1/expenses/:id', ({ params }) => {
    const e = expenses.find((x) => x.id === params.id);
    return e ? HttpResponse.json(e) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/expenses', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: expenses.filter((e) => !st || e.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/expenses/:id/approve', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/expenses/:id/dispute', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/expenses/:id/void', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/expenses', () => receipt(uuid(46_900))),
  http.get('*/api/v1/cash-batches', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: batches.filter((b) => !st || b.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/cash-batches/:id/settle', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/adjustments/:id', ({ params }) => {
    const a = adjustments.find((x) => x.id === params.id);
    return a ? HttpResponse.json(a) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/adjustments', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: adjustments.filter((a) => !st || a.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/adjustments/:id/apply', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/adjustments', () => receipt(uuid(44_900))),
  http.get('*/api/v1/payments/:id', ({ params }) => {
    const p = all.find((x) => x.id === params.id);
    return p ? HttpResponse.json(p) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/allocations', ({ request }) => {
    const p = new URL(request.url).searchParams.get('payment');
    return HttpResponse.json({
      items: allocationsFixture.filter((a) => !p || a.payment === p),
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/payments/:id/allocate', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/invoices/:id/summary', ({ params }) => {
    const i = invoices.find((x) => x.id === params.id);
    if (!i) return HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
    return HttpResponse.json({
      id: i.id,
      ref: i.ref,
      job: i.job,
      revision: i.revision,
      issued: i.issued,
      currency: 'EGP',
      discount: i.discount,
      taxes: i.taxes,
      total: i.total,
      state: i.state,
      paid: 50_000,
      outstanding: i.total - 50_000,
      lines: invLines
        .filter((l) => l.invoice === i.id)
        .map(({ id, description, qty, price, discount, total }) => ({
          id,
          description,
          qty,
          price,
          discount,
          total,
        })),
    });
  }),
  http.get('*/api/v1/invoices/:id/receipt', ({ params }) =>
    HttpResponse.json({
      id: params.id,
      ref: 'R',
      revision: 1,
      total: 150_000,
      currency: 'EGP',
      payments: [{ payment: uuid(17_004), method: 'cash', amount: 50_000, verified: '2026-12-21T10:00:00Z' }],
    }),
  ),
  http.get('*/api/v1/invoices/:id', ({ params }) => {
    const i = invoices.find((x) => x.id === params.id);
    return i ? HttpResponse.json(i) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/invoices', ({ request }) => {
    const q = new URL(request.url).searchParams;
    return HttpResponse.json({
      items: invoices.filter(
        (i) => (!q.get('state') || i.state === q.get('state')) && (!q.get('job') || i.job === q.get('job')),
      ),
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/invoice-lines', ({ request }) => {
    const inv = new URL(request.url).searchParams.get('invoice');
    return HttpResponse.json({ items: invLines.filter((l) => !inv || l.invoice === inv), next_cursor: null });
  }),
  http.post('*/api/v1/jobs/:id/invoices', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/invoices/:id/issue', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/payments', ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: all.filter((p) => !state || p.state === state), next_cursor: null });
  }),
  http.post('*/api/v1/payments', () =>
    HttpResponse.json({ id: uuid(17_900), version: 1, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/payments/:id/verify', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
];
