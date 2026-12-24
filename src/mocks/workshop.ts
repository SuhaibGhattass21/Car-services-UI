import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const workshopIds = { bay: uuid(29_001), tech: uuid(29_002), booked: uuid(29_101) };
const resources = [
  {
    ...stamp,
    id: workshopIds.bay,
    workshop: uuid(800),
    kind: 'bay',
    label: 'Bay 1',
    specialty: 'Brakes',
    available: true,
  },
  {
    ...stamp,
    id: workshopIds.tech,
    workshop: uuid(800),
    kind: 'technician',
    staff: uuid(201),
    label: 'Samir',
    specialty: 'Electrical',
    available: true,
  },
];
/** A booking today at 10:00–12:00 Cairo, whatever day the tests run on. */
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
const at = (h: number) => new Date(`${today()}T${String(h - 2).padStart(2, '0')}:00:00Z`).toISOString();
const reservations = () => [
  {
    ...stamp,
    id: workshopIds.booked,
    work: uuid(23_002),
    resource: workshopIds.bay,
    starts: at(10),
    ends: at(12),
    priority: 1,
    state: 'booked',
  },
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });

export const lineIds = { plenty: uuid(30_001) };
const logs = [
  {
    ...stamp,
    id: uuid(30_101),
    work: uuid(23_003),
    technician: uuid(201),
    performed: 'Replaced front pads',
    tests: 'Road test 5 km',
    result: 'pass',
    completed: '2026-12-21T12:00:00Z',
    outcome: 'Pedal firm',
  },
];
const used = [
  {
    ...stamp,
    id: uuid(30_201),
    work: uuid(23_003),
    description: 'Front brake pads',
    qty: 1,
    unit: 'set',
    technician: uuid(201),
  },
];
export const workshopMock = [
  http.get('*/api/v1/repair-logs', () => HttpResponse.json({ items: logs, next_cursor: null })),
  http.get('*/api/v1/consumptions', () => HttpResponse.json({ items: used, next_cursor: null })),
  http.get('*/api/v1/purchase-lines/:id/balance', () =>
    HttpResponse.json({ received: 10, issued: 4, returned: 1, available: 7 }),
  ),
  http.post('*/api/v1/repair-logs', () => receipt(uuid(30_900))),
  http.post('*/api/v1/consumptions', () => receipt(uuid(30_901))),
  http.get('*/api/v1/resources', () => HttpResponse.json({ items: resources, next_cursor: null })),
  http.get('*/api/v1/reservations', () => HttpResponse.json({ items: reservations(), next_cursor: null })),
  http.post('*/api/v1/resources', () => receipt(uuid(29_900))),
  http.post('*/api/v1/reservations/:id/cancel', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/reservations/:id/release', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/reservations', () => receipt(uuid(29_901))),
];
