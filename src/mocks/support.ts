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

export const warrantyIds = { terms: uuid(38_001) };
export const claimIds = {
  pending: uuid(38_101),
  reviewed: uuid(38_102),
  noCover: uuid(38_103),
  done: uuid(38_104),
};
const claim = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  support: caseIds.callback,
  coverage: warrantyIds.terms,
  issue: 'Pads worn after two weeks',
  decision: 'pending',
  ...over,
});
const claims = [
  claim(claimIds.pending),
  claim(claimIds.reviewed, { reviewer: uuid(201), eligibility: 'Inside the provider period' }),
  claim(claimIds.noCover, { coverage: undefined }),
  claim(claimIds.done, {
    decision: 'accepted',
    reviewer: uuid(201),
    eligibility: 'Covered',
    resolution: 'Replaced under provider terms',
  }),
];
const warranty = {
  ...stamp,
  id: warrantyIds.terms,
  line: uuid(28_001),
  provider: uuid(31_001),
  terms: '12 months or 20,000 km,\nparts only.\nNo cover for wear items.',
  start_event: 'Date of installation',
  starts: '2026-12-01T00:00:00Z',
  ends: '2027-12-01T00:00:00Z',
  exclusions: 'Tyres',
};
const survey = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(39_000 + n),
  job: uuid(20_000 + n),
  invited: '2026-12-15T09:00:00Z',
  ...over,
});
export const surveyList = [
  survey(1, { score: 5, comments: 'Quick and clear', responded: '2026-12-16T09:00:00Z' }),
  survey(2, { score: 1, comments: 'Waited too long', responded: '2026-12-16T10:00:00Z' }),
  survey(3),
  survey(4),
];
export const supportMock = [
  http.get('*/api/v1/surveys', () => HttpResponse.json({ items: surveyList, next_cursor: null })),
  http.get('*/api/v1/warranties/:id', () => HttpResponse.json(warranty)),
  http.get('*/api/v1/warranties', () => HttpResponse.json({ items: [warranty], next_cursor: null })),
  http.get('*/api/v1/claims/:id', ({ params }) => {
    const c = claims.find((x) => x.id === params.id);
    return c ? HttpResponse.json(c) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/claims', () => HttpResponse.json({ items: claims, next_cursor: null })),
  http.post('*/api/v1/claims/:id/review', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/claims/:id/decide', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/claims', () => receipt(uuid(38_900))),
  http.post('*/api/v1/warranties', () => receipt(uuid(38_901))),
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
