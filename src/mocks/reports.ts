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

export const reportsMock = [
  http.get('*/api/v1/reports/:report', ({ params }) =>
    HttpResponse.json({
      items: metrics[String(params.report)] ?? [{ code: 'total', value: 5, unit: 'count', count: 5 }],
      next_cursor: null,
    }),
  ),
];
