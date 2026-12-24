import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const request = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(10_000 + n),
  ref: `REQ-2026-${String(400 + n).padStart(6, '0')}`,
  guest_phone: '+201000000000',
  contact_name: 'Karim Adel',
  verification: 'pending',
  vehicle: uuid(700),
  channel: 'call_center',
  priority: 'emergency',
  hazard: false,
  issue: 'Engine stopped',
  address: 'Corniche, Smouha',
  method: 'undecided',
  state: 'submitted',
  ...over,
});
export const requestIds = {
  ready: uuid(10_008),
  submitted: uuid(10_001),
  review: uuid(10_002),
  fees: uuid(10_003),
  held: uuid(10_004),
  confirmed: uuid(10_005),
  cancelled: uuid(10_006),
  hazard: uuid(10_007),
};
const all = [
  request(1),
  request(2, { state: 'review', district: uuid(9501) }),
  request(3, { state: 'fees', district: uuid(9501) }),
  request(4, { state: 'held', district: uuid(9501) }),
  request(5, { state: 'confirmed', district: uuid(9501) }),
  request(6, { state: 'cancelled' }),
  request(7, { hazard: true, priority: 'scheduled' }),
  request(8, { state: 'review', district: uuid(9501) }),
];

const verificationOf: Record<string, string> = { [uuid(10_002)]: 'required', [uuid(10_008)]: 'complete' };

export const requestsMock = [
  http.get('*/api/v1/requests', ({ request: req }) => {
    const state = new URL(req.url).searchParams.get('state');
    return HttpResponse.json({ items: all.filter((r) => !state || r.state === state), next_cursor: null });
  }),
  http.get('*/api/v1/requests/:id', ({ params }) => {
    const r = all.find((x) => x.id === params.id);
    return r ? HttpResponse.json(r) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/request-items', () =>
    HttpResponse.json({
      items: [
        { ...stamp, id: uuid(11_001), request: uuid(10_001), service: uuid(161), detail: 'Tow to workshop' },
      ],
      next_cursor: null,
    }),
  ),
  http.get('*/api/v1/triages', ({ request: req }) => {
    const id = new URL(req.url).searchParams.get('request') ?? uuid(10_001);
    return HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(12_001),
          request: id,
          starts: 'no',
          smoke: 'yes',
          leak: 'unknown',
          hot: 'na',
          fuel_smell: 'no',
          road_hazard: 'yes',
          preference: 'tow',
          verification: verificationOf[id] ?? 'unassessed',
        },
      ],
      next_cursor: null,
    });
  }),
  ...['classify', 'triage', 'decide', 'cancel'].map((op) =>
    http.post(`*/api/v1/requests/:id/${op}`, ({ params }) =>
      HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
    ),
  ),
  http.get('*/api/v1/requests/:id/conversion', ({ params }) =>
    HttpResponse.json({
      id: params.id,
      state: 'fees',
      blockers: params.id === uuid(10_003) ? [] : ['deposit_unverified:Finance'],
    }),
  ),
  http.post('*/api/v1/requests/:id/confirm', ({ params }) =>
    HttpResponse.json({
      id: params.id,
      version: 3,
      correlation: crypto.randomUUID(),
      related: [uuid(16_001)],
    }),
  ),
  http.get('*/api/v1/job-holds', () =>
    HttpResponse.json({
      items: [
        {
          ...stamp,
          id: uuid(13_001),
          request: uuid(10_004),
          department: 'Finance',
          reason: 'Deposit not verified',
          next_action: 'Verify the transfer',
          opened: '2026-12-20T10:00:00Z',
        },
      ],
      next_cursor: null,
    }),
  ),
];
