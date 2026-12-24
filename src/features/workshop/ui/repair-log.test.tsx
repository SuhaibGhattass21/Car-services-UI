import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { RepairLogPage } from './repair-log';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const work = '00000000-0000-4000-8000-000000023003';
const app = () =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Workshop'], permissions: [], expires_at: '' }}>
      <RepairLogPage work={work} />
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

test('the log shows what was done, tested and used', async () => {
  app();
  expect(await screen.findByText('Replaced front pads')).toBeVisible();
  expect(screen.getByText(/Road test 5 km/)).toBeVisible();
  expect(await screen.findByText('Front brake pads')).toBeVisible();
});

test('an entry needs work, tests and a completion time before it can be added', async () => {
  const user = userEvent.setup();
  app();
  const add = await screen.findByRole('button', { name: 'Add the entry' });
  expect(add).toBeDisabled();
  await user.type(screen.getByLabelText(/^Work performed/), 'Bled the brakes');
  await user.type(screen.getByLabelText(/^Tests done/), 'Pedal test');
  await user.type(screen.getByLabelText(/^Completed at/), '2026-12-22T11:00');
  await user.click(add);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/repair-logs'))?.body).toMatchObject({
      work,
      performed: 'Bled the brakes',
      tests: 'Pedal test',
      result: 'pass',
    }),
  );
});

test('using more than was issued is refused and explained', async () => {
  server.use(
    http.post('*/api/v1/consumptions', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['over_issued:Purchasing'] },
        { status: 422 },
      ),
    ),
  );
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Record use' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/^Part/), 'Brake fluid');
  await user.type(within(dialog).getByLabelText(/^Quantity/), '9');
  await user.type(within(dialog).getByLabelText(/^Unit/), 'litre');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Record use' })
      .find((b) => b.textContent === 'Record use')!,
  );
  expect(await screen.findByText(/more than was issued to this order/)).toBeVisible();
});

test('what is left comes from the server, never from a sum in the browser', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Record use' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(
    within(dialog).getByLabelText(/^Purchased line id/),
    '00000000-0000-4000-8000-000000030001',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Check what is left' }));
  expect(await within(dialog).findByText('Left: 7 (received 10, issued 4, returned 1)')).toBeVisible();
});
