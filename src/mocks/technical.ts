import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:00:00Z', updated_at: '2026-12-20T09:00:00Z' };
export const diagWork = { returned: uuid(23_002), fresh: uuid(23_001), submitted: uuid(23_003) };
export const diagIds = { returned: uuid(25_001), revision: uuid(25_002), submitted: uuid(25_003) };
const diag = (id: string, work: string, state: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  work,
  author: uuid(200),
  form: uuid(26_000),
  symptoms: 'Grinding when braking',
  findings: 'Pads worn to the metal',
  components: ['front pads', 'front discs'],
  proposed: 'Replace pads and skim discs',
  labor: 45_000,
  severity: 'high',
  eta: '2026-12-22T12:00:00Z',
  state,
  ...over,
});
const diagnoses = [
  diag(diagIds.returned, diagWork.returned, 'returned'),
  diag(diagIds.revision, diagWork.returned, 'draft', {
    created_at: '2026-12-21T09:00:00Z',
    findings: 'Pads and discs worn',
  }),
  diag(diagIds.submitted, diagWork.submitted, 'submitted'),
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });

// Restricted feedback lives here and is answered only to its readers. The browser build keeps it in the tab's
// sessionStorage so a test can write on one page load and read on another; it is mock data, never real feedback.
const memory: Record<string, unknown>[] = [];
const key = 'mock-feedback';
const stored = () => {
  if (typeof sessionStorage === 'undefined') return memory;
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? '[]') as Record<string, unknown>[];
  } catch {
    return [];
  }
};
const save = (items: Record<string, unknown>[]) => {
  if (typeof sessionStorage === 'undefined') memory.splice(0, memory.length, ...items);
  else sessionStorage.setItem(key, JSON.stringify(items));
};
export const resetFeedback = () => save([]);
/** With a `mock-roles` cookie (the browser build) the roles are enforced; component tests send none and are let through. */
const allowed = (cookies: Record<string, string>, ...roles: string[]) =>
  cookies['mock-roles'] === undefined ||
  decodeURIComponent(cookies['mock-roles'])
    .split(',')
    .some((r) => roles.includes(r));

export const technicalMock = [
  http.get('*/api/v1/work-orders/:id/feedback', ({ params, cookies }) => {
    if (!allowed(cookies, 'OpsManager', 'Ops', 'SA'))
      return HttpResponse.json({ code: 'forbidden', message: 'x' }, { status: 403 });
    return HttpResponse.json({ items: stored().filter((f) => f.work === params.id), next_cursor: null });
  }),
  http.post('*/api/v1/work-orders/:id/feedback', async ({ params, request, cookies }) => {
    if (!allowed(cookies, 'Workshop', 'Technical'))
      return HttpResponse.json({ code: 'forbidden', message: 'x' }, { status: 403 });
    const body = (await request.json()) as { workshop: string; findings: string; recommendations?: string };
    const id = crypto.randomUUID();
    save([
      ...stored(),
      {
        ...stamp,
        id,
        work: params.id,
        workshop: body.workshop,
        author: uuid(200),
        findings: body.findings,
        recommendations: body.recommendations,
        recorded: new Date().toISOString(),
      },
    ]);
    return HttpResponse.json({ id, version: 1, correlation: crypto.randomUUID() });
  }),
  http.get('*/api/v1/diagnoses', ({ request }) => {
    const w = new URL(request.url).searchParams.get('work');
    return HttpResponse.json({ items: diagnoses.filter((d) => !w || d.work === w), next_cursor: null });
  }),
  // The review has no labour and no author: only what Operations needs to supervise.
  http.get('*/api/v1/diagnoses/:id/technical-review', ({ params }) => {
    const d = diagnoses.find((x) => x.id === params.id);
    if (!d) return HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
    return HttpResponse.json({
      id: d.id,
      work: d.work,
      findings: d.findings,
      components: d.components,
      proposed: d.proposed,
      severity: d.severity,
      state: d.state,
    });
  }),
  http.get('*/api/v1/diagnoses/:id/cost', ({ params }) => {
    const d = diagnoses.find((x) => x.id === params.id);
    return d
      ? HttpResponse.json({ id: d.id, labor: d.labor })
      : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/diagnoses', () => receipt('diagnosis')),
  ...['submit', 'decide', 'revise'].map((op) =>
    http.post(`*/api/v1/diagnoses/:id/${op}`, ({ params }) => receipt(String(params.id))),
  ),
];
