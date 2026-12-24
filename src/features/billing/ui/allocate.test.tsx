import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { paymentIds } from '@/mocks/billing';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { AllocatePage } from './allocate';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (id = paymentIds.verified) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Finance'], permissions: [], expires_at: '' }}>
      <AllocatePage id={id} />
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  server.events.on('request:start', async ({ request }) => {
    if (request.method === 'POST')
      sent.push({
        path: new URL(request.url).pathname,
        body: await request
          .clone()
          .json()
          .catch(() => null),
      });
  });
  server.use(
    http.get('*/api/v1/quotations', () => HttpResponse.json({ items: [], next_cursor: null })),
    http.get('*/api/v1/fee-offers', () =>
      HttpResponse.json({ items: [{ id: 'o', state: 'accepted' }], next_cursor: null }),
    ),
    http.get('*/api/v1/fee-components', () =>
      HttpResponse.json({
        items: [{ id: '00000000-0000-4000-8000-000000009002', description: 'Call-out', amount: 50_000 }],
        next_cursor: null,
      }),
    ),
  );
});
afterEach(() => server.events.removeAllListeners());

test('a deposit already matched to a fee is shown as used and cannot be typed on', async () => {
  app();
  const used = await screen.findByText('Used by this payment');
  expect(used.closest('li')).toHaveTextContent('Call-out');
  expect(within(used.closest('li')!).queryByRole('textbox')).toBeNull();
});

test('amounts typed per charge are sent, and nothing else', async () => {
  const user = userEvent.setup();
  app();
  const field = await screen.findByLabelText('Amount to allocate: Line 3');
  await user.type(field, '300');
  await user.click(screen.getByRole('button', { name: 'Allocate' }));
  await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Allocate' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/allocate'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/allocate'))!.body).toEqual({
    allocations: [{ invoice_line: '00000000-0000-4000-8000-000000042003', amount: 30_000 }],
  });
});

test('too much is refused by the server and explained', async () => {
  server.use(
    http.post('*/api/v1/payments/:id/allocate', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['over_allocated:Finance'] },
        { status: 422 },
      ),
    ),
  );
  const user = userEvent.setup();
  app();
  await user.type(await screen.findByLabelText('Amount to allocate: Line 3'), '9999');
  await user.click(screen.getByRole('button', { name: 'Allocate' }));
  await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Allocate' }));
  expect(
    await screen.findByText('The amount is more than this payment or the charge can take.'),
  ).toBeVisible();
});

test('a reversal shows the original and its opposite', async () => {
  app();
  const section = (await screen.findByRole('heading', { name: 'Already allocated' })).closest('section')!;
  expect(await within(section).findByText(/Reversed by/)).toBeVisible();
  expect(within(section).getAllByRole('listitem')).toHaveLength(3);
});

test('the invoice position comes from the server summary: paid and outstanding', async () => {
  app();
  const heading = (await screen.findAllByRole('heading', { name: 'Invoice position' }))[0]!;
  const sec = heading.closest('section')!;
  expect(await within(sec).findByText('Outstanding')).toBeVisible();
  expect(within(sec).getByText('Paid')).toBeVisible();
});

test('a payment not yet verified offers no allocate button', async () => {
  app(paymentIds.plain);
  expect(await screen.findByText('Only a verified payment can be allocated.')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Allocate' })).toBeNull();
});
