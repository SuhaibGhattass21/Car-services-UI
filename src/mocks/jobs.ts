import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
const job = (n: number, over: Record<string, unknown> = {}) => ({
  custody: undefined as string | undefined,
  ...stamp,
  id: uuid(20_000 + n),
  ref: `JOB-2026-${String(100 + n).padStart(6, '0')}`,
  request: uuid(10_009),
  vehicle: uuid(700),
  coordinator: uuid(200),
  state: 'active',
  ...over,
});
export const jobIds = {
  active: uuid(20_001),
  held: uuid(20_002),
  tow: uuid(20_003),
  ready: uuid(20_005),
  released: uuid(20_006),
  closed: uuid(20_004),
};
const jobs = [
  job(1),
  job(2),
  job(3, { custody: uuid(21_000), state: 'active' }),
  job(4, { state: 'closed', closed_at: '2026-12-21T10:00:00Z' }),
  job(5, { state: 'ready' }),
  job(7, { state: 'active', custody: uuid(21_000) }),
  job(6, { state: 'released' }),
];
const hold = (n: number, over: Record<string, unknown>) => ({
  ...stamp,
  id: uuid(22_000 + n),
  request: uuid(10_005),
  job: jobIds.held,
  department: 'Finance',
  reason: 'Deposit not verified',
  next_action: 'Verify the transfer',
  opened: '2026-12-20T10:00:00Z',
  ...over,
});
export const holdIds = { finance: uuid(22_001), ops: uuid(22_002) };
const holds = [
  {
    ...stamp,
    id: uuid(13_001),
    request: uuid(10_004),
    department: 'Finance',
    reason: 'Deposit not verified',
    next_action: 'Verify the transfer',
    opened: '2026-12-20T10:00:00Z',
  },
  hold(1, {}),
  hold(2, { department: 'Ops', reason: 'Waiting for the owner' }),
  hold(3, { cleared: '2026-12-20T12:00:00Z', reason: 'Old hold' }),
];
const wo = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(23_000 + n),
  ref: `WO-000${n}`,
  job: jobIds.active,
  item: uuid(11_001),
  scope: 'Replace front brake pads',
  state: 'pending',
  ...over,
});
export const workIds = {
  pending: uuid(23_001),
  authorized: uuid(23_002),
  running: uuid(23_003),
  done: uuid(23_004),
};
const workOrders = [
  wo(101, { id: uuid(23_101), ref: 'WO-0101', state: 'completed' }),
  wo(102, { id: uuid(23_102), ref: 'WO-0102', state: 'completed' }),
  wo(103, { id: uuid(23_103), ref: 'WO-0103', state: 'completed' }),
  wo(104, { id: uuid(23_104), ref: 'WO-0104', state: 'completed', failed_qc: uuid(32_103) }),
  wo(1),
  wo(2, { state: 'authorized', workshop: uuid(800) }),
  wo(3, { state: 'in_progress', workshop: uuid(800) }),
  wo(4, { state: 'completed' }),
];

export const jobsMock = [
  // `mock-rows=N` in a cookie asks for N generated jobs: the speed budget needs a long queue (task 13.2).
  http.get('*/api/v1/jobs', ({ request, cookies }) => {
    const n = Number(cookies['mock-rows'] ?? 0);
    if (n > 0 && !new URL(request.url).searchParams.has('custody'))
      return HttpResponse.json({
        items: Array.from({ length: n }, (_, i) =>
          job(300 + i, { id: uuid(60_000 + i), ref: `JOB-2026-${String(900_000 + i)}`, state: 'active' }),
        ),
        next_cursor: null,
      });
    return undefined;
  }),
  http.get('*/api/v1/jobs', ({ request }) => {
    const q = new URL(request.url).searchParams;
    const state = q.get('state');
    const custody = q.get('custody');
    return HttpResponse.json({
      items: jobs.filter((j) => (!state || j.state === state) && (!custody || j.custody === custody)),
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/jobs/:id', ({ params }) => {
    const j = jobs.find((x) => x.id === params.id);
    return j ? HttpResponse.json(j) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/job-holds', ({ request }) => {
    const q = new URL(request.url).searchParams;
    const j = q.get('job');
    const r = q.get('request');
    return HttpResponse.json({
      items: holds.filter(
        (h) => (!j || ('job' in h && h.job === j)) && (!r || h.request === r) && (j || r || true),
      ),
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/work-orders', ({ request }) => {
    const q = new URL(request.url).searchParams;
    const j = q.get('job');
    const st = q.get('state');
    return HttpResponse.json({
      items: workOrders.filter((w) => (!j || w.job === j) && (!st || w.state === st)),
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/work-orders/:id', ({ params }) => {
    const w = workOrders.find((x) => x.id === params.id);
    return w ? HttpResponse.json(w) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  // The real answer has no prices. The mock adds some on purpose: the page must still never show them.
  http.get('*/api/v1/work-orders/:id/specification', () =>
    HttpResponse.json({
      items: [
        {
          id: uuid(24_100),
          work: uuid(23_001),
          description: 'Front brake pads',
          qty: 1,
          unit: 'set',
          brand: 'Bosch',
          condition: 'new',
          cost: 70_000,
          selling: 90_000,
          total: 99_000,
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/work-orders/:id/transition', async ({ params, request }) => {
    const { event } = (await request.json()) as { event: string };
    const w = workOrders.find((x) => x.id === params.id);
    if (event === 'start' && w?.state === 'pending')
      return HttpResponse.json(
        { code: 'not_authorized', message: 'x', errors: ['authorization_missing:Operations'] },
        { status: 422 },
      );
    return HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() });
  }),
  http.post('*/api/v1/work-orders/:id/assign', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/jobs/:id/work-orders', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 1, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/jobs/:id/milestones', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 4, correlation: crypto.randomUUID() }),
  ),
  http.get('*/api/v1/requests/:id/items', () =>
    HttpResponse.json({
      items: [{ id: uuid(24_001), request: uuid(10_009), service: uuid(9_801) }],
      next_cursor: null,
    }),
  ),
  ...['release', 'close', 'terminate', 'reclassify', 'linked', 'reopen'].map((op) =>
    http.post(`*/api/v1/jobs/:id/${op}`, ({ params }) =>
      HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
    ),
  ),
  http.post('*/api/v1/jobs/:id/hold', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/job-holds/:id/clear', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
];
