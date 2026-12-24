import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const payment = (n: number, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id: uuid(17_000 + n),
  request: uuid(10_004),
  method: 'instapay',
  amount: 10_000,
  currency: 'EGP',
  payer: 'Karim Adel',
  transaction_ref: `IP-${1000 + n}`,
  proof: uuid(18_000 + n),
  received: '2026-12-20T09:00:00Z',
  state: 'pending',
  ...over,
});
export const paymentIds = {
  plain: uuid(17_001),
  repeatedA: uuid(17_002),
  repeatedB: uuid(17_003),
  verified: uuid(17_004),
};
const all = [
  payment(1),
  payment(2, { transaction_ref: 'IP-SAME' }),
  payment(3, { transaction_ref: 'ip-same ' }),
  payment(4, { state: 'verified', method: 'cash', transaction_ref: undefined, proof: undefined }),
];
export const billingMock = [
  http.get('*/api/v1/payments', ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    return HttpResponse.json({ items: all.filter((p) => !state || p.state === state), next_cursor: null });
  }),
  http.post('*/api/v1/payments', () =>
    HttpResponse.json({ id: uuid(17_900), version: 1, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/payments/:id/verify', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, correlation: crypto.randomUUID() }),
  ),
];
