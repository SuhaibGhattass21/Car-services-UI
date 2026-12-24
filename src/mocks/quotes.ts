import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:00:00Z', updated_at: '2026-12-20T09:00:00Z' };
export const quoteIds = { draft: uuid(27_001), approved: uuid(27_002) };
const quote = (id: string, ref: string, state: string, over: Record<string, unknown> = {}) => ({
  ...stamp,
  id,
  job: uuid(20_001),
  ref,
  revision: 1,
  kind: 'repair',
  policy: uuid(8201),
  expires: '2026-12-30T10:00:00Z',
  terms: 'Valid for 10 days',
  currency: 'EGP',
  cost_basis: 150_000,
  fixed: 0,
  rate: 0,
  minimum: 0,
  company_fee: 20_000,
  discount: 5_000,
  total: 250_000,
  deposit: 50_000,
  state,
  ...over,
});
const quotes = [
  quote(quoteIds.draft, 'Q-2026-0001', 'draft'),
  quote(quoteIds.approved, 'Q-2026-0002', 'approved'),
];
const line = (n: number) => ({
  ...stamp,
  id: uuid(28_000 + n),
  quote: quoteIds.draft,
  work: uuid(23_001),
  kind: 'part',
  description: n === 1 ? 'Front brake pads' : 'Labour',
  qty: 1,
  unit: n === 1 ? 'set' : 'job',
  cost: n === 1 ? 70_000 : 45_000,
  selling: n === 1 ? 120_000 : 80_000,
  discount: 0,
  fee: 10_000,
  total: n === 1 ? 130_000 : 90_000,
});
export const loaded: string[] = [];
const rev = (n: number, state: string, over: Record<string, unknown> = {}) => ({
  id: uuid(27_100 + n),
  ref: `Q-2026-01${n}`,
  revision: n,
  kind: 'repair',
  state,
  expires: '2026-12-30T10:00:00Z',
  ...over,
});
export const revIds = {
  draft: uuid(27_101),
  review: uuid(27_102),
  approved: uuid(27_103),
  published: uuid(27_104),
};
const revisionSets: Record<string, ReturnType<typeof rev>[]> = {
  [uuid(20_001)]: [
    rev(1, 'invalidated'),
    rev(2, 'approved'),
    rev(3, 'published', { expires: '2027-01-05T10:00:00Z' }),
  ],
  [uuid(20_002)]: [rev(1, 'draft')],
  [uuid(20_003)]: [rev(1, 'review')],
};

export const quotesMock = [
  http.get('*/api/v1/jobs/:id/quote-revisions', ({ params }) =>
    HttpResponse.json({ items: revisionSets[String(params.id)] ?? [], next_cursor: null }),
  ),
  http.get('*/api/v1/records/:id/version', () => HttpResponse.json({ version: 7 })),
  ...['submit', 'review', 'discount', 'publish', 'invalidate', 'expire'].map((op) =>
    http.post(`*/api/v1/quotations/:id/${op}`, ({ params }) =>
      HttpResponse.json({ id: params.id, version: 8, correlation: crypto.randomUUID() }),
    ),
  ),
  http.get('*/api/v1/quotations', ({ request }) => {
    const q = new URL(request.url).searchParams;
    loaded.push('list');
    return HttpResponse.json({
      items: quotes.filter(
        (x) => (!q.get('state') || x.state === q.get('state')) && (!q.get('job') || x.job === q.get('job')),
      ),
      next_cursor: null,
    });
  }),
  http.get('*/api/v1/quotations/:id', ({ params }) => {
    loaded.push('full');
    const x = quotes.find((y) => y.id === params.id);
    return x ? HttpResponse.json(x) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/quote-lines', () => HttpResponse.json({ items: [line(1), line(2)], next_cursor: null })),
  http.get('*/api/v1/jobs/:id/estimates', () =>
    HttpResponse.json({
      items: [{ id: uuid(25_001), work: uuid(23_001), labor: 45_000, state: 'validated' }],
      next_cursor: null,
    }),
  ),
  http.get('*/api/v1/jobs/:id/sourcing', () =>
    HttpResponse.json({
      items: [
        {
          id: uuid(29_001),
          part: uuid(30_001),
          provider: uuid(800),
          cost: 70_000,
          available: 4,
          valid_until: '2026-12-31T00:00:00Z',
        },
      ],
      next_cursor: null,
    }),
  ),
  http.post('*/api/v1/jobs/:id/quotes', () =>
    HttpResponse.json({ id: quoteIds.draft, version: 1, correlation: crypto.randomUUID() }),
  ),
  http.post('*/api/v1/jobs/:id/estimate-inputs', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 1, correlation: crypto.randomUUID() }),
  ),
];
