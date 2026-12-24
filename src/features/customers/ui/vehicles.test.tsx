import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { customerIds, vehicleId } from '@/mocks/customers';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { VehiclePage, VehiclesPage } from './vehicles';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
const gets: string[] = [];
beforeEach(() => {
  sent.length = 0;
  gets.length = 0;
  server.events.on('request:start', async ({ request }) => {
    const path = new URL(request.url).pathname;
    if (request.method === 'GET') gets.push(path);
    else
      sent.push({
        path,
        body: await request
          .clone()
          .json()
          .catch(() => null),
      });
  });
});
afterEach(() => server.events.removeAllListeners());

test('the list shows plates and offers filters by make, model and colour', async () => {
  app(<VehiclesPage />, ['CS']);
  expect(await screen.findByText('س ط ع 4821')).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Filter' })).toBeVisible();
});

test('a duplicate plate never reveals the owner', async () => {
  server.use(
    http.post('*/api/v1/vehicles', () =>
      HttpResponse.json({ code: 'plate_exists', message: 'x' }, { status: 409 }),
    ),
  );
  const user = userEvent.setup();
  app(<VehiclesPage />, ['CS']);
  await user.click(await screen.findByRole('button', { name: 'Register a vehicle' }));
  const dialog = await screen.findByRole('dialog');
  const make = await within(dialog).findByLabelText('Make');
  await user.selectOptions(make, (await within(make).findAllByRole('option'))[1]!);
  const model = await within(dialog).findByLabelText('Model');
  await waitFor(() => expect(within(model).getAllByRole('option').length).toBeGreaterThan(1));
  await user.selectOptions(model, within(model).getAllByRole('option')[1]!);
  await user.type(within(dialog).getByLabelText(/^Plate/), 'س ط ع 4821');
  await user.type(within(dialog).getByLabelText(/^Year/), '2021');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Register a vehicle' })
      .find((b) => b.textContent === 'Register a vehicle')!,
  );
  expect(
    await screen.findByText(/ownership review has been opened for it. The present owner is not shown/),
  ).toBeVisible();
  expect(document.body).not.toHaveTextContent(/Karim Adel|Mona Hany/);
});

test('after a transfer the old jobs still show their old owner to staff', async () => {
  server.use(
    http.get('*/api/v1/jobs', () =>
      HttpResponse.json({
        items: [
          {
            id: 'j1',
            ref: 'JOB-OLD',
            state: 'closed',
            owner: customerIds.mona,
            vehicle: vehicleId,
            version: 1,
            created_at: '',
            updated_at: '',
          },
        ],
        next_cursor: null,
      }),
    ),
  );
  app(<VehiclePage id={vehicleId} />, ['CS']);
  const jobs = (await screen.findByRole('heading', { name: 'Jobs on this car' })).closest('section')!;
  expect(await within(jobs).findByText('Mona Hany')).toBeVisible();
  const owners = screen.getByRole('heading', { name: 'Owners over time' }).closest('section')!;
  expect(await within(owners).findByText('Present')).toBeVisible();
  expect(within(owners).getAllByRole('listitem')).toHaveLength(2);
});

test('technical notes are their own request, only for Technical, and only on demand', async () => {
  const user = userEvent.setup();
  const first = app(<VehiclePage id={vehicleId} />, ['CS']);
  await screen.findByRole('heading', { name: 'Owners over time' });
  expect(screen.queryByRole('heading', { name: 'Technical notes' })).toBeNull();
  first.unmount();
  app(<VehiclePage id={vehicleId} />, ['Technical']);
  await screen.findByRole('heading', { name: 'Technical notes' });
  expect(gets.some((g) => g.endsWith('/technical'))).toBe(false);
  await user.click(screen.getByRole('button', { name: 'Load the notes' }));
  expect(await screen.findByDisplayValue('Rear left tyre worn')).toBeVisible();
  expect(gets.some((g) => g.endsWith('/technical'))).toBe(true);
});

test('only the Super Admin transfers, and the dialog says earlier jobs keep their owner', async () => {
  const first = app(<VehiclePage id={vehicleId} />, ['CS']);
  await screen.findByRole('heading', { name: 'Owners over time' });
  expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
  first.unmount();
  app(<VehiclePage id={vehicleId} />, ['SA']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Transfer ownership' }));
  expect(await screen.findByText(/earlier jobs keep their earlier owner/)).toBeVisible();
});
