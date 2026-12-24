import { http, HttpResponse } from 'msw';
import { customers as listed, vehicles as listedVehicles } from './pickers';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const customerIds = { karim: uuid(35_001), mona: uuid(35_002) };
export const secretPhone = '+201009998877';
const customer = (id: string, name: string) => ({
  ...stamp,
  id,
  actor: uuid(35_500),
  full_name: name,
  source: 'call_center',
  registered_at: '2026-11-01T09:00:00Z',
});
const customers = [
  customer(customerIds.karim, 'Karim Adel'),
  customer(customerIds.mona, 'Mona Hany'),
  ...listed,
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });
/** Counts, so a test can prove the phone was asked for only on request. */
export const asked = { contact: 0 };

export const vehicleId = listedVehicles[0]!.id;
const owners = [
  {
    ...stamp,
    id: uuid(35_201),
    customer: customerIds.mona,
    vehicle: vehicleId,
    starts: '2025-01-01T00:00:00Z',
    ends: '2026-06-01T00:00:00Z',
    declaration: '2025-01-01T00:00:00Z',
  },
  {
    ...stamp,
    id: uuid(35_202),
    customer: customerIds.karim,
    vehicle: vehicleId,
    starts: '2026-06-01T00:00:00Z',
    declaration: '2026-06-01T00:00:00Z',
  },
];
export const interactionIds = { follow: uuid(36_001), team: uuid(36_002) };
const interaction = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  customer: customerIds.karim,
  agent: uuid(201),
  channel: 'phone',
  direction: 'inbound',
  occurred: '2026-12-21T09:00:00Z',
  summary: 'Asked about the quote',
  outcome: 'Will call back',
  visibility: 'related',
  ...over,
});
let interactions = [
  interaction(interactionIds.follow, { follow_up: '2026-12-26T10:00:00Z' }),
  interaction(interactionIds.team, { summary: 'Customer was upset about waiting', visibility: 'team' }),
];
export const customersMock = [
  http.get('*/api/v1/interactions', ({ request }) => {
    const c = new URL(request.url).searchParams.get('customer');
    return HttpResponse.json({
      items: interactions.filter((i) => !c || i.customer === c),
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/interactions/:id/complete', ({ params }) => {
    interactions = interactions.map((i) =>
      i.id === params.id ? { ...i, completed: '2026-12-24T09:00:00Z' } : i,
    );
    return receipt(String(params.id));
  }),
  http.post('*/api/v1/interactions', () => receipt(uuid(36_900))),
  http.get('*/api/v1/vehicles/:id/technical', ({ params }) =>
    HttpResponse.json({
      id: params.id,
      notes: 'Rear left tyre worn',
      mileage: 82_000,
      vin: 'WVWZZZ1KZAW000001',
    }),
  ),
  http.get('*/api/v1/vehicles/:id', ({ params }) => {
    const v = listedVehicles.find((x) => x.id === params.id);
    return v ? HttpResponse.json(v) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.post('*/api/v1/vehicles/:id/transfer', ({ params }) => receipt(String(params.id))),
  http.patch('*/api/v1/vehicles/:id', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/vehicles', () => receipt(uuid(35_901))),
  http.get('*/api/v1/customers/:id/contact', ({ params }) => {
    asked.contact += 1;
    return HttpResponse.json({ id: params.id, full_name: 'Karim Adel', phone: secretPhone });
  }),
  http.get('*/api/v1/customers/:id', ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    return c ? HttpResponse.json(c) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/ownerships', ({ request }) => {
    const v = new URL(request.url).searchParams.get('vehicle');
    if (v) return HttpResponse.json({ items: owners.filter((o) => o.vehicle === v), next_cursor: null });
    return HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(35_100),
          customer: customerIds.karim,
          vehicle: uuid(700),
          starts: '2026-01-01T00:00:00Z',
          declaration: '2026-01-01T00:00:00Z',
        },
      ],
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/customers/:id/deactivate', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/customers', () => receipt(uuid(35_900))),
];
