import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:00:00Z', updated_at: '2026-12-20T09:00:00Z' };
export const qcTemplate = uuid(31_001);
const criterion = (n: number, en: string, critical = false) => ({
  ...stamp,
  id: uuid(31_100 + n),
  template: qcTemplate,
  code: `c${n}`,
  position: n,
  label_en: en,
  label_ar: `معيار ${n}`,
  kind: 'boolean',
  required: true,
  critical,
});
export const criteria = [
  criterion(1, 'Brakes hold under load', true),
  criterion(2, 'No fluid leaks'),
  criterion(3, 'Wheels torqued'),
];
const receipt = (id: string) => HttpResponse.json({ id, version: 1, correlation: crypto.randomUUID() });

const report = (id: string, work: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  work,
  form: uuid(1),
  method: 'physical',
  reviewer: uuid(200),
  findings: 'Brake pedal sinks',
  critical: false,
  result: 'draft',
  ...over,
});
export const reportIds = {
  draft: uuid(32_101),
  critical: uuid(32_102),
  failed: uuid(32_103),
  conditional: uuid(32_104),
};
export const reportWork = {
  draft: uuid(23_101),
  critical: uuid(23_102),
  failed: uuid(23_103),
  conditional: uuid(23_104),
};
const byWork: Record<string, ReturnType<typeof report>> = {
  [reportWork.draft]: report(reportIds.draft, reportWork.draft),
  [reportWork.critical]: report(reportIds.critical, reportWork.critical, { critical: true }),
  [reportWork.failed]: report(reportIds.failed, reportWork.failed, { result: 'fail' }),
  [reportWork.conditional]: report(reportIds.conditional, reportWork.conditional, { result: 'conditional' }),
};
export const qualityMock = [
  http.get('*/api/v1/release-exceptions', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(34_001),
          report: reportIds.conditional,
          findings: 'Scuff',
          owner: uuid(500),
          state: 'accepted',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/qc-reports/:id/route', () =>
    HttpResponse.json({ corrective_work: uuid(23_200), task: uuid(5_900) }),
  ),
  http.post('*/api/v1/qc-reports/:id/decide', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/qc-reports/:id/disclose', ({ params }) => receipt(String(params.id))),
  http.get('*/api/v1/templates/:id/fields', ({ params }) =>
    HttpResponse.json({ items: params.id === qcTemplate ? criteria : [], next_cursor: null }),
  ),
  http.get('*/api/v1/qc-reports', ({ request }) => {
    const w = new URL(request.url).searchParams.get('work');
    if (w && byWork[w]) return HttpResponse.json({ items: [byWork[w]], next_cursor: null });
    return HttpResponse.json({
      items: w
        ? []
        : [
            {
              ...stamp,
              id: uuid(32_001),
              work: uuid(23_099),
              form: uuid(1),
              method: 'physical',
              reviewer: uuid(200),
              findings: 'ok',
              critical: false,
              result: 'pass',
            },
          ],
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/submissions/:id', ({ params }) =>
    HttpResponse.json({
      ...stamp,
      id: params.id,
      template: qcTemplate,
      author: uuid(200),
      captured: '2026-12-20T09:00:00Z',
    }),
  ),
  http.get('*/api/v1/answers', ({ request }) =>
    HttpResponse.json({
      items: criteria.map((c, i) => ({
        ...stamp,
        id: uuid(33_100 + i),
        submission: new URL(request.url).searchParams.get('submission'),
        question: c.id,
        status: i === 2 ? 'na' : 'answered',
        ...(i === 2 ? {} : { value: { value: i === 0 } }),
        ...(i === 1 ? { note: 'A drop every minute' } : {}),
      })),
      next_cursor: null,
    }),
  ),
  http.get('*/api/v1/work-orders/:id/qc-result', ({ params }) => {
    const r = byWork[String(params.id)];
    return HttpResponse.json({
      items: r ? [{ id: r.id, result: r.result, critical: r.critical, findings: r.findings }] : [],
    });
  }),
  http.post('*/api/v1/forms', () => receipt(uuid(33_001))),
  http.post('*/api/v1/work-orders/:id/qc', ({ params }) => receipt(String(params.id))),
];
