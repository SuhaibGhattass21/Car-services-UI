import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
const offer = (n: number, request: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(14_000 + n),
  request,
  revision: 1,
  purpose: 'initial',
  fees: 25_000,
  deposit: 10_000,
  policy: uuid(8201),
  proposed_by: uuid(200),
  state: 'draft',
  ...over,
});
const comp = (n: number, offerId: string, description: string, amount: number) => ({
  ...stamp,
  id: uuid(15_000 + n),
  offer: offerId,
  description,
  amount,
});

export const feeIds = {
  empty: uuid(10_001),
  draft: uuid(10_002),
  approved: uuid(10_003),
  zero: uuid(10_004),
  returned: uuid(10_005),
};
export const offerIds = {
  draft: uuid(14_001),
  approved: uuid(14_002),
  zero: uuid(14_003),
  rejected: uuid(14_004),
  revised: uuid(14_005),
};
const transportRequest = uuid(10_009);
const offers = [
  offer(6, transportRequest, { purpose: 'transport', state: 'draft', fees: 12_000, deposit: 0 }),
  offer(1, feeIds.draft),
  offer(2, feeIds.approved, { state: 'approved', approved_by: uuid(201) }),
  offer(3, feeIds.zero, { state: 'approved', fees: 0, deposit: 0 }),
  offer(4, feeIds.returned, { revision: 1, state: 'rejected', fees: 30_000 }),
  offer(5, feeIds.returned, { revision: 2, fees: 20_000, reason: 'Distance was over-counted' }),
];
const components = [
  comp(1, offerIds.draft, 'Tow, first 10 km', 15_000),
  comp(2, offerIds.draft, 'Night call-out', 10_000),
  comp(3, offerIds.rejected, 'Tow, first 10 km', 20_000),
  comp(4, offerIds.rejected, 'Night call-out', 10_000),
  comp(5, offerIds.revised, 'Tow, first 10 km', 15_000),
  comp(6, offerIds.revised, 'Night call-out', 5_000),
];
const receipt = (id: string) => HttpResponse.json({ id, version: 2, correlation: crypto.randomUUID() });

export const feesMock = [
  http.get('*/api/v1/fee-offers', ({ request }) => {
    const r = new URL(request.url).searchParams.get('request');
    return HttpResponse.json({ items: offers.filter((o) => !r || o.request === r), next_cursor: null });
  }),
  http.get('*/api/v1/fee-components', ({ request }) => {
    const o = new URL(request.url).searchParams.get('offer');
    return HttpResponse.json({ items: components.filter((c) => !o || c.offer === o), next_cursor: null });
  }),
  http.post('*/api/v1/requests/:id/offers', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/fee-offers/:id/publish', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/fee-offers/:id/review', ({ params }) => receipt(String(params.id))),
];
