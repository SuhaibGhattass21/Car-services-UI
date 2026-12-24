import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
const job = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(20_000 + n),
  ref: `JOB-2026-${String(100 + n).padStart(6, '0')}`,
  request: uuid(10_005),
  vehicle: uuid(700),
  coordinator: uuid(200),
  state: 'active',
  ...over,
});
export const jobIds = { active: uuid(20_001), held: uuid(20_002), tow: uuid(20_003) };
const jobs = [
  job(1),
  job(2),
  job(3, { custody: uuid(21_000), state: 'active' }),
  job(4, { state: 'closed', closed_at: '2026-12-21T10:00:00Z' }),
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
const workOrders = [
  {
    ...stamp,
    id: uuid(23_001),
    ref: 'WO-0001',
    job: jobIds.active,
    item: uuid(11_001),
    scope: 'Replace front brake pads',
    state: 'in_progress',
  },
];

export const jobsMock = [
  http.get('*/api/v1/jobs', ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: jobs.filter((j) => !state || j.state === state), next_cursor: null });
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
    const j = new URL(request.url).searchParams.get('job');
    return HttpResponse.json({ items: workOrders.filter((w) => !j || w.job === j), next_cursor: null });
  }),
  http.post('*/api/v1/jobs/:id/hold', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/job-holds/:id/clear', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
];
