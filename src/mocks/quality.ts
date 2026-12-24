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

export const qualityMock = [
  http.get('*/api/v1/templates/:id/fields', ({ params }) =>
    HttpResponse.json({ items: params.id === qcTemplate ? criteria : [], next_cursor: null }),
  ),
  http.get('*/api/v1/qc-reports', ({ request }) => {
    const w = new URL(request.url).searchParams.get('work');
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
  http.post('*/api/v1/forms', () => receipt(uuid(33_001))),
  http.post('*/api/v1/work-orders/:id/qc', ({ params }) => receipt(String(params.id))),
];
