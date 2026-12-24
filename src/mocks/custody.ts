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

export const handoverIds = {
  draft: uuid(23_501),
  sealed: uuid(23_502),
  changed: uuid(23_503),
  prior: uuid(23_504),
  ret: uuid(23_505),
  unsigned: uuid(23_506),
};
const handover = (id: string, over: Record<string, unknown> = {}) => ({
  pin_at: undefined as string | undefined,
  digest: undefined as string | undefined,
  ...stamp,
  id,
  custody: custodyIds.held,
  job: uuid(20_003),
  kind: 'pickup',
  from_party: 'Karim Adel',
  to_party: 'Driver Samir',
  location: 'Smouha',
  captured: '2026-12-20T09:00:00Z',
  state: 'draft',
  ...over,
});
const handovers = [
  handover(handoverIds.draft),
  handover(handoverIds.sealed, {
    state: 'pending',
    pin_at: '2026-12-20T09:01:00Z',
    digest: 'abcdef0123456789',
  }),
  handover(handoverIds.prior, {
    state: 'verified',
    captured: '2026-12-19T09:00:00Z',
    exterior: 'Clean',
    mileage: 1000,
    digest: '1111222233334444',
  }),
  handover(handoverIds.ret, {
    custody: custodyIds.pending,
    kind: 'return',
    state: 'pending',
    pin_at: '2026-12-20T09:01:00Z',
    digest: 'aaaabbbbccccdddd',
  }),
  handover(handoverIds.unsigned, {
    state: 'pending',
    pin_at: '2026-12-20T09:01:00Z',
    digest: '9999888877776666',
    exterior: 'Scratch on door',
    mileage: 1000,
  }),
  handover(handoverIds.changed, {
    state: 'pending',
    pin_at: '2026-12-20T09:01:00Z',
    digest: 'ffff000011112222',
  }),
];
const signature = (id: string, h: string, capacity: string, digest: string) => ({
  ...stamp,
  id,
  handover: h,
  party: 'x',
  capacity,
  proof: uuid(1),
  digest,
  signed_at: '2026-12-20T09:05:00Z',
});
const signatures = [
  signature(uuid(24_001), handoverIds.sealed, 'customer', 'abcdef0123456789'),
  signature(uuid(24_002), handoverIds.changed, 'customer', 'abcdef0123456789'),
  signature(uuid(24_003), handoverIds.ret, 'customer', 'aaaabbbbccccdddd'),
  signature(uuid(24_004), handoverIds.ret, 'field', 'aaaabbbbccccdddd'),
  signature(uuid(24_005), handoverIds.unsigned, 'customer', '9999888877776666'),
];
export const deliveryIds = { planned: uuid(27_001), failed: uuid(27_002), done: uuid(27_003) };
const delivery = (id: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  custody: custodyIds.held,
  job: uuid(20_003),
  method: 'home',
  location: 'Smouha, Alexandria',
  recipient: 'Karim Adel',
  planned: '2026-12-22T10:00:00Z',
  state: 'planned',
  ...over,
});
const deliveries = [
  delivery(deliveryIds.planned),
  delivery(deliveryIds.failed, {
    state: 'failed',
    planned: '2026-12-21T10:00:00Z',
    method: 'collection',
    recipient: 'Sara Nabil',
    reason: 'Owner did not arrive',
  }),
  delivery(deliveryIds.done, {
    state: 'completed',
    planned: '2026-12-20T10:00:00Z',
    recipient: 'Mona Hany',
    return_event: handoverIds.ret,
  }),
];
export const custodyMock = [
  http.get('*/api/v1/deliveries', ({ request }) => {
    const st = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: deliveries.filter((d) => !st || d.state === st), next_cursor: null });
  }),
  http.post('*/api/v1/deliveries/:id/outcome', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/deliveries', () => receipt(uuid(27_900))),
  http.get('*/api/v1/handovers', ({ request }) => {
    const c = new URL(request.url).searchParams.get('custody');
    return HttpResponse.json({ items: handovers.filter((h) => !c || h.custody === c), next_cursor: null });
  }),
  http.get('*/api/v1/handovers/:id/packet', ({ params }) => {
    const h = handovers.find((x) => x.id === params.id);
    return h?.digest
      ? HttpResponse.json({
          id: h.id,
          state: h.state,
          kind: h.kind,
          location: h.location,
          captured: h.captured,
          pin_at: h.pin_at,
          digest: h.digest,
        })
      : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/handovers/:id', ({ params }) => {
    const h = handovers.find((x) => x.id === params.id);
    return h ? HttpResponse.json(h) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/signatures', ({ request }) => {
    const h = new URL(request.url).searchParams.get('handover');
    return HttpResponse.json({ items: signatures.filter((s) => !h || s.handover === h), next_cursor: null });
  }),
  http.get('*/api/v1/custodies/:id/release-check', ({ params }) =>
    HttpResponse.json(
      params.id === custodyIds.pending
        ? { allowed: false, blockers: ['job_unsettled:Finance'], jobs: [uuid(20_003)] }
        : { allowed: true, blockers: [], jobs: [] },
    ),
  ),
  http.get('*/api/v1/attachments', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(25_001),
          asset: uuid(26_001),
          target_type: 'handover',
          target: handoverIds.unsigned,
          purpose: 'handover_evidence',
          visibility: 'operations',
        },
        {
          ...stamp,
          id: uuid(25_002),
          asset: uuid(26_002),
          target_type: 'handover',
          target: handoverIds.prior,
          purpose: 'handover_evidence',
          visibility: 'operations',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/handovers/:id/verify', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/custodies/:id/handovers', () => receipt(handoverIds.draft)),
  http.post('*/api/v1/handovers/:id/submit', ({ params }) => receipt(String(params.id))),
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
