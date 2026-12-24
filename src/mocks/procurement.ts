import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const providerIds = { workshop: uuid(31_001), supplier: uuid(31_002), tow: uuid(31_003) };
const provider = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  name: 'Delta Garage',
  kind: 'workshop',
  internal: false,
  phone: '+201001234567',
  address: 'Smouha, Alexandria',
  contacts: [],
  capabilities: ['Brakes', 'Electrical'],
  availability: 'Sat–Thu 9–18',
  rating: 4,
  active: true,
  ...over,
});
const providers = [
  provider(providerIds.workshop),
  provider(providerIds.supplier, { name: 'Alex Parts', kind: 'supplier', capabilities: ['Brake pads'] }),
  provider(providerIds.tow, { name: 'Sea Road Tow', kind: 'tow', internal: true, capabilities: ['Flatbed'] }),
];
const receipt = (id: string) => HttpResponse.json({ id, version: 1, correlation: crypto.randomUUID() });
/** Counts, so a test can prove that Operations never asked for prices. */
export const asked = { commercial: 0 };

export const partIds = { sourcing: uuid(32_001), available: uuid(32_002) };
const part = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  work: uuid(23_002),
  description: 'Front brake pads',
  qty: 1,
  unit: 'set',
  specification: 'Ceramic, OEM size',
  condition: 'new',
  requested_by: uuid(201),
  state: 'sourcing',
  ...over,
});
const parts = [
  part(partIds.sourcing),
  part(partIds.available, { description: 'Oil filter', state: 'available' }),
];
/** Counts, so a test can prove that Technical never asked for costs. */
export const askedOffers = { n: 0 };
export const orderIds = { draftJob: uuid(33_001), approved: uuid(33_002), internal: uuid(33_003) };
const purchase = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  ref: `PO-${id.slice(-4)}`,
  kind: 'job',
  job: uuid(20_001),
  provider: providerIds.supplier,
  location: 'Workshop',
  terms: 'Net 14',
  total: 240_000,
  revision: 1,
  state: 'draft',
  ...over,
});
const purchases = [
  purchase(orderIds.draftJob),
  purchase(orderIds.approved, { state: 'approved' }),
  purchase(orderIds.internal, {
    kind: 'internal',
    job: undefined,
    department: uuid(40),
    state: 'draft',
    total: 50_000,
  }),
];
const poLine = (n: number, p: string) => ({
  ...stamp,
  id: uuid(33_100 + n),
  purchase: p,
  description: 'Brake pads',
  qty: 2,
  unit: 'set',
  cost: 120_000,
});
export const procurementMock = [
  http.get('*/api/v1/purchases/:id/manager-view', ({ params }) => {
    const p = purchases.find((x) => x.id === params.id);
    return p
      ? HttpResponse.json({ ...p, lines: [poLine(1, p.id)] })
      : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/purchases/:id', ({ params }) => {
    const p = purchases.find((x) => x.id === params.id);
    return p ? HttpResponse.json(p) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/purchases', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: purchases.filter((p) => !st || p.state === st), next_cursor: null });
  }),
  http.get('*/api/v1/purchase-lines', ({ request }) => {
    const p = new URL(request.url).searchParams.get('purchase');
    return HttpResponse.json({ items: p ? [poLine(1, p)] : [], next_cursor: null });
  }),
  http.get('*/api/v1/movements', ({ request }) => {
    const line = new URL(request.url).searchParams.get('line');
    return HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(34_001),
          line,
          kind: 'receive',
          qty: 2,
          source: 'supplier',
          destination: 'stock',
          receiver: uuid(201),
          occurred: '2026-12-21T09:00:00Z',
        },
      ],
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/purchase-lines/:id/movements', () => receipt(uuid(34_900))),
  http.post('*/api/v1/purchases/:id/authorize', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/purchases/:id/order', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/purchases/:id/revise', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/purchases/:id/cancel', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/purchases/:id/close', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/purchases', () => receipt(uuid(33_900))),
  http.get('*/api/v1/part-requests/:id', ({ params }) => {
    const p = parts.find((x) => x.id === params.id);
    return p ? HttpResponse.json(p) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/part-requests', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: parts.filter((p) => !st || p.state === st), next_cursor: null });
  }),
  http.get('*/api/v1/supplier-offers', () => {
    askedOffers.n += 1;
    return HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(32_101),
          part: partIds.sourcing,
          provider: providerIds.supplier,
          cost: 120_000,
          available: 4,
          valid_until: '2099-01-01T00:00:00Z',
        },
        {
          ...stamp,
          id: uuid(32_102),
          part: partIds.sourcing,
          provider: providerIds.workshop,
          cost: 95_000,
          available: 2,
          valid_until: '2020-01-01T00:00:00Z',
        },
      ],
      next_cursor: null,
    });
  }),
  http.post('*/api/v1/part-requests/:id/availability', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/part-requests/:id/cancel', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/part-requests', () => receipt(uuid(32_900))),
  http.post('*/api/v1/supplier-offers', () => receipt(uuid(32_901))),
  http.get('*/api/v1/providers/:id/commercial', ({ params }) => {
    asked.commercial += 1;
    return HttpResponse.json({
      id: params.id,
      pricing: 'Brake job from 1,200 EGP',
      terms: 'Net 14 days',
      contract: uuid(31_900),
    });
  }),
  http.get('*/api/v1/providers/:id', ({ params }) => {
    const p = providers.find((x) => x.id === params.id);
    return p ? HttpResponse.json(p) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/providers', () => HttpResponse.json({ items: providers, next_cursor: null })),
  http.get('*/api/v1/compatibilities', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(31_501),
          provider: providerIds.workshop,
          make: uuid(1_001),
          specification: 'Ceramic pads',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/providers', () => receipt(uuid(31_800))),
  http.post('*/api/v1/compatibilities', () => receipt(uuid(31_801))),
];
