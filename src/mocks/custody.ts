import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const custodyIds = { held: uuid(21_000), pending: uuid(21_001) };
const custody = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  vehicle: uuid(700),
  opened: '2026-12-20T08:00:00Z',
  state: 'held',
  ...over,
});
const all = [custody(custodyIds.held), custody(custodyIds.pending, { vehicle: uuid(701), state: 'pending' })];
const leg = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(22_000 + n),
  job: uuid(20_003),
  custody: custodyIds.held,
  kind: 'pickup',
  mode: 'tow',
  origin: 'Smouha',
  destination: 'Workshop',
  planned: `2026-12-2${n}T09:00:00Z`,
  state: 'planned',
  ...over,
});
export const legIds = {
  planned: uuid(22_001),
  authorized: uuid(22_002),
  moving: uuid(22_003),
  charged: uuid(22_004),
};
const legs = [
  leg(1),
  leg(2, { state: 'authorized', kind: 'transfer' }),
  leg(3, { state: 'moving', kind: 'delivery' }),
  leg(4, { state: 'completed', offer: uuid(9_900) }),
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });

export const custodyMock = [
  http.get('*/api/v1/custodies', ({ request }) => {
    const s = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: all.filter((c) => !s || c.state === s), next_cursor: null });
  }),
  http.get('*/api/v1/custodies/:id', ({ params }) => {
    const c = all.find((x) => x.id === params.id);
    return c ? HttpResponse.json(c) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/legs', ({ request }) => {
    const c = new URL(request.url).searchParams.get('custody');
    return HttpResponse.json({ items: legs.filter((l) => !c || l.custody === c), next_cursor: null });
  }),
  http.get('*/api/v1/jobs/:id/location', () =>
    HttpResponse.json({
      subject: uuid(700),
      lat: 31.2,
      lon: 29.9,
      captured: new Date(Date.now() - 120_000).toISOString(),
      status: 'stale',
    }),
  ),
  http.post('*/api/v1/legs', () => receipt(uuid(22_900))),
  http.post('*/api/v1/legs/:id/transition', ({ params }) => receipt(String(params.id))),
  // A second job for the same car joins the chain that already exists.
  http.post('*/api/v1/jobs/:id/custody', () => receipt(custodyIds.held)),
];
