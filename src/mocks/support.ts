import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const caseIds = {
  callback: uuid(37_001),
  complaint: uuid(37_002),
  resolved: uuid(37_003),
  review: uuid(37_004),
  done: uuid(37_005),
};
const sc = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  ref: `CASE-${id.slice(-4)}`,
  customer: uuid(35_001),
  job: uuid(20_004),
  vehicle: uuid(700),
  kind: 'complaint',
  summary: 'Pedal feels soft again',
  priority: false,
  opened: '2026-12-10T09:00:00Z',
  state: 'open',
  ...over,
});
const cases = [
  sc(caseIds.complaint),
  sc(caseIds.callback, {
    kind: 'callback',
    summary: 'Brakes again after the job',
    priority: true,
    opened: '2026-12-15T09:00:00Z',
  }),
  sc(caseIds.review, { state: 'review', kind: 'dispute', opened: '2026-12-08T09:00:00Z' }),
  sc(caseIds.resolved, {
    state: 'resolved',
    resolution: 'Re-checked and fixed',
    opened: '2026-12-05T09:00:00Z',
  }),
  sc(caseIds.done, { state: 'closed', resolution: 'Fixed', opened: '2026-11-05T09:00:00Z' }),
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });

export const supportMock = [
  http.get('*/api/v1/support-cases/:id', ({ params }) => {
    const c = cases.find((x) => x.id === params.id);
    return c ? HttpResponse.json(c) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/support-cases', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: cases.filter((c) => !st || c.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/support-cases/:id/assess', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/support-cases/:id/resolve', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/support-cases/:id/close', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/support-cases', () => receipt(uuid(37_900))),
];
