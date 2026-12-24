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

export const procurementMock = [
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
