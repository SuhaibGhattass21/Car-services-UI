import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { deliveryIds } from '@/mocks/custody';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { DeliveriesPage } from './deliveries';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (roles = ['CS']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <DeliveriesPage />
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
});
afterEach(() => server.events.removeAllListeners());
const card = async (text: string) => (await screen.findByText(text, { exact: false })).closest('li')!;

test('the list is by day with method, place and recipient', async () => {
  app();
  const days = await screen.findAllByRole('heading', { level: 2 });
  expect(days.length).toBeGreaterThanOrEqual(3);
  const planned = await card('Karim Adel');
  expect(planned).toHaveTextContent('Smouha, Alexandria');
  expect(planned).toHaveTextContent('Karim Adel');
});

test('completing without a verified return is refused and explained', async () => {
  server.use(
    http.post('*/api/v1/deliveries/:id/outcome', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['return_not_verified:Operations'] },
        { status: 422 },
      ),
    ),
  );
  app();
  const planned = await card('Karim Adel');
  await userEvent.click(within(planned).getByRole('button', { name: 'Complete' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name: 'Complete' })
      .find((b) => b.textContent === 'Complete')!,
  );
  expect(await screen.findByText(/The return is not verified yet · Operations/)).toBeVisible();
});

test('a failed delivery keeps the custody open and says who holds the car', async () => {
  app();
  const failed = await card('Sara Nabil');
  expect(within(failed).getByText(/The car stays in custody: we hold it/)).toBeVisible();
  expect(within(failed).getByText(/Owner did not arrive/)).toBeVisible();
  expect(within(failed).getByRole('button', { name: 'Reschedule' })).toBeVisible();
  expect(within(failed).queryByRole('button', { name: 'Complete' })).toBeNull();
});

test('marking a delivery as failed needs a reason', async () => {
  app();
  const planned = await card('Karim Adel');
  await userEvent.click(within(planned).getByRole('button', { name: 'Mark as failed' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Mark as failed' })
    .find((b) => b.textContent === 'Mark as failed')!;
  expect(go).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Road closed');
  await userEvent.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith(`/${deliveryIds.planned}/outcome`))?.body).toEqual({
      event: 'fail',
      reason: 'Road closed',
    }),
  );
});

test('no storage charge appears anywhere on the page', async () => {
  app();
  await card('Karim Adel');
  expect(document.body).not.toHaveTextContent(/storage|fee|charge/i);
});
