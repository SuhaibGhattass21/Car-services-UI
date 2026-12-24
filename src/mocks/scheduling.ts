import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' };
const visit = (n: number, over: Record<string, unknown>) => ({
  ...stamp,
  id: uuid(19_000 + n),
  request: uuid(10_001),
  method: 'pickup',
  location: 'Smouha garage',
  capacity: 'available',
  state: 'requested',
  requested: '2026-12-20T07:30:00Z',
  ...over,
});
export const visitIds = { winter: uuid(19_001), confirmed: uuid(19_002), clocks: uuid(19_004) };
const all = [
  visit(1, {}),
  visit(2, {
    state: 'confirmed',
    requested: '2026-12-20T07:40:00Z',
    confirmed: '2026-12-20T09:10:00Z',
    assigned: uuid(200),
    capacity: 'available',
  }),
  visit(3, { requested: '2026-12-20T07:50:00Z', capacity: 'unavailable', reason: 'No bay free' }),
  // Egypt's clocks move at midnight on 2026-04-24: 22:30Z on the 23rd is 01:30 on the 24th in Cairo.
  visit(4, { requested: '2026-04-23T22:30:00Z', capacity: 'pending' }),
];
export const schedulingMock = [
  http.get('*/api/v1/appointments', () => HttpResponse.json({ items: all, next_cursor: null })),
  http.post('*/api/v1/requests', () =>
    HttpResponse.json({
      id: uuid(10_900),
      version: 1,
      correlation: crypto.randomUUID(),
      related: [uuid(10_001)],
    }),
  ),
  http.post('*/api/v1/requests/:id/appointments', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 1, correlation: crypto.randomUUID() }),
  ),
  ...['confirm', 'reschedule', 'complete'].map((op) =>
    http.post(`*/api/v1/appointments/:id/${op}`, ({ params }) =>
      HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
    ),
  ),
];
