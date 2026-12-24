import { http, HttpResponse } from 'msw';

const metrics: Record<string, unknown[]> = {
  response: [
    { code: 'median_response', value: 18, unit: 'minutes', count: 120 },
    { code: 'p90_response', value: 42, unit: 'minutes', count: 120 },
  ],
  funnel: [
    { code: 'calls', value: 200, unit: 'count', count: 200 },
    { code: 'confirmed', value: 120, unit: 'count', count: 200 },
    { code: 'closed', value: 90, unit: 'count', count: 200 },
  ],
  quality: [{ code: 'first_pass_rate', unit: 'percent', count: 0 }],
  workforce: [
    { code: 'tasks_done', value: 42, unit: 'count', group: 'output', count: 42 },
    { code: 'manager_rating', value: 4, unit: 'count', group: 'evaluation', count: 3 },
  ],
  profitability: [{ code: 'margin', signed_amount: 1_250_000, unit: 'egp', count: 31 }],
  finance: [{ code: 'received', value: 3_400_000, unit: 'egp', count: 80 }],
  many: Array.from({ length: 8 }, (_, i) => ({ code: `s${i + 1}`, value: i + 1, unit: 'count', count: 10 })),
};

export const exportIds = {
  ready: '00000000-0000-4000-8000-000000048001',
  expired: '00000000-0000-4000-8000-000000048002',
  denied: '00000000-0000-4000-8000-000000048003',
  running: '00000000-0000-4000-8000-000000048004',
};
const jobs: Record<string, { state: string; asset?: string; expires?: string }> = {
  [exportIds.ready]: {
    state: 'ready',
    asset: '00000000-0000-4000-8000-000000048900',
    expires: '2099-01-01T00:00:00Z',
  },
  [exportIds.expired]: { state: 'expired', asset: '00000000-0000-4000-8000-000000048901' },
  [exportIds.running]: { state: 'running' },
};
export const reportsMock = [
  http.get('*/api/v1/exports/:id/status', ({ params }) => {
    const id = String(params.id);
    if (id === exportIds.denied)
      return HttpResponse.json({ code: 'forbidden', message: 'x' }, { status: 403 });
    const j = jobs[id];
    return j
      ? HttpResponse.json({ id, ...j })
      : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/exports', () =>
    HttpResponse.json({
      id: '00000000-0000-4000-8000-000000048999',
      version: 1,
      correlation: crypto.randomUUID(),
    }),
  ),
  http.get('*/api/v1/reports/:report', ({ params }) =>
    HttpResponse.json({
      items: metrics[String(params.report)] ?? [{ code: 'total', value: 5, unit: 'count', count: 5 }],
      next_cursor: null,
    }),
  ),
];
