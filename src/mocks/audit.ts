import { http, HttpResponse } from 'msw';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const stamp = { version: 1, created_at: '2026-12-20T09:14:00Z', updated_at: '2026-12-20T09:14:00Z' };
export const auditIds = { changed: uuid(49_001), hidden: uuid(49_002) };
const events = [
  {
    ...stamp,
    id: auditIds.changed,
    actor: uuid(300),
    action: 'policy.publish',
    target_type: 'policy',
    target: uuid(8_202),
    before_data: { deposit: { percent: 20 }, name: 'Standard' },
    after_data: { deposit: { percent: 30 }, name: 'Standard' },
    reason: 'Season change',
    correlation: uuid(49_900),
    occurred: '2026-12-21T09:00:00Z',
  },
  {
    ...stamp,
    id: auditIds.hidden,
    actor: uuid(301),
    action: 'customer.update',
    target_type: 'customer',
    target: uuid(35_001),
    before_data: { phone: '[redacted]', name: 'Karim' },
    after_data: { phone: '***', name: 'Karim Adel' },
    correlation: uuid(49_901),
    occurred: '2026-12-22T09:00:00Z',
  },
];

export const auditMock = [
  http.get('*/api/v1/audit-events/:id', ({ params }) => {
    const e = events.find((x) => x.id === params.id);
    return e ? HttpResponse.json(e) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/audit-events', ({ request }) => {
    const a = new URL(request.url).searchParams.get('actor');
    return HttpResponse.json({ items: events.filter((e) => !a || e.actor === a), next_cursor: null });
  }),
];
