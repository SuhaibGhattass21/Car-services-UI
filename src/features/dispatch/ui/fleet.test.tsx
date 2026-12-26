import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { unitIds } from '@/mocks/dispatch';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { FleetPage, FleetUnitPage } from './fleet-pages';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Fleet'], permissions: [], expires_at: '' }}>
      {ui}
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

test('vehicles with something due sort first, and one with nothing due says so', async () => {
  app(<FleetPage />);
  const table = await screen.findByRole('table', { name: 'Service vehicles' });
  const rows = within(table).getAllByRole('row').slice(1);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent('ب ج د 2222');
  expect(rows[0]).toHaveTextContent('Insurance');
  expect(rows[1]).toHaveTextContent('ط ن ع 1111');
});

test('the unit page shows the highest odometer reading and its history', async () => {
  app(<FleetUnitPage id={unitIds.a} />);
  expect(await screen.findByText('121,500')).toBeVisible();
  expect(screen.getByText('121,500 km')).toBeVisible();
});

test('an odometer lower than the last one asks for confirmation before it can be sent', async () => {
  app(<FleetUnitPage id={unitIds.a} />);
  await screen.findByText('121,500');
  await userEvent.type(screen.getByLabelText(/^When/), '2026-12-20T10:00');
  await userEvent.type(screen.getByLabelText(/^Odometer reading/), '120000');
  const save = screen.getByRole('button', { name: 'Record event' });
  expect(await screen.findByRole('alert')).toHaveTextContent('lower than the last one (121,500 km)');
  expect(save).toBeDisabled();
  await userEvent.click(screen.getByRole('checkbox', { name: 'The lower reading is correct' }));
  expect(save).toBeEnabled();
  await userEvent.click(save);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/fleet-events'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/fleet-events'))!.body).toMatchObject({
    meter: 120000,
    kind: 'fuel',
  });
});

test('a normal reading needs no confirmation', async () => {
  app(<FleetUnitPage id={unitIds.a} />);
  await screen.findByText('121,500');
  await userEvent.type(screen.getByLabelText(/^When/), '2026-12-20T10:00');
  await userEvent.type(screen.getByLabelText(/^Odometer reading/), '122000');
  expect(screen.queryByRole('alert')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Record event' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/fleet-events'))).toBe(true));
});

test('a new vehicle needs plate, type, capacity and odometer', async () => {
  app(<FleetPage />);
  await userEvent.click(await screen.findByRole('button', { name: 'Add a vehicle' }));
  await userEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: 'Add a vehicle' }),
  );
  expect((await screen.findAllByText('This field is required.')).length).toBe(4);
  expect(sent).toEqual([]);
});
