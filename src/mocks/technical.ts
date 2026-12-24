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

export const technicalMock = [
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
  http.post('*/api/v1/diagnoses', () => receipt('diagnosis')),
  ...['submit', 'decide', 'revise'].map((op) =>
    http.post(`*/api/v1/diagnoses/:id/${op}`, ({ params }) => receipt(String(params.id))),
  ),
];
