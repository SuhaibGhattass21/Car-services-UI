import { http, HttpResponse } from 'msw';
import { customers as listed } from './pickers';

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

export const customersMock = [
  http.get('*/api/v1/customers/:id/contact', ({ params }) => {
    asked.contact += 1;
    return HttpResponse.json({ id: params.id, full_name: 'Karim Adel', phone: secretPhone });
  }),
  http.get('*/api/v1/customers/:id', ({ params }) => {
    const c = customers.find((x) => x.id === params.id);
    return c ? HttpResponse.json(c) : HttpResponse.json({ code: 'not_found', message: 'x' }, { status: 404 });
  }),
  http.get('*/api/v1/ownerships', () =>
    HttpResponse.json({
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
    }),
  ),
  http.post('*/api/v1/customers/:id/deactivate', ({ params }) => receipt(String(params.id))),
  http.post('*/api/v1/customers', () => receipt(uuid(35_900))),
];
