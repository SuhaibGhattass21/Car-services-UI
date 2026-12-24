import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { SessionProvider } from '@/shared/session';
import { server } from '@/mocks/server';
import { AppointmentsPage } from './appointments-page';
import { NewRequest } from './new-request';

const app = (ui: React.ReactElement, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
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

async function pickDay(day: string) {
  const input = await screen.findByLabelText(/^Day/);
  await userEvent.clear(input);
  await userEvent.type(input, day);
}

test('visits are listed by hour with their capacity decision', async () => {
  app(<AppointmentsPage />, ['Ops']);
  await pickDay('2026-12-20');
  const list = await screen.findByRole('list', { name: 'Visits' });
  const hours = within(list)
    .getAllByText(/^\d\d:00$/)
    .map((h) => h.textContent);
  expect(hours).toEqual(['09:00', '11:00']);
  expect(within(list).getAllByText('Capacity available')).toHaveLength(2);
  expect(within(list).getByText('No capacity')).toBeVisible();
  expect(within(list).getByText('No bay free')).toBeVisible();
});

test('times are Cairo times across the clock change', async () => {
  app(<AppointmentsPage />, ['Ops']);
  await pickDay('2026-04-24');
  const list = await screen.findByRole('list', { name: 'Visits' });
  expect(within(list).getByText('01:00')).toBeVisible();
  expect(within(list).getByText('01:30')).toBeVisible();
  await pickDay('2026-04-23');
  expect(await screen.findByText('No visits on this day.')).toBeVisible();
});

test('Operations confirms a visit with a time, and the time is sent as UTC', async () => {
  app(<AppointmentsPage />, ['Ops']);
  await pickDay('2026-12-20');
  await userEvent.click(
    (await screen.findAllByRole('button', { name: /Actions for the visit at 09:30/ }))[0]!,
  );
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Confirm' }));
  const dialog = await screen.findByRole('dialog');
  const time = within(dialog).getByLabelText(/Confirmed time/);
  await userEvent.clear(time);
  await userEvent.type(time, '2026-12-20T12:00');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/confirm'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/confirm'))!.body).toMatchObject({
    confirmed: '2026-12-20T10:00:00.000Z',
  });
});

test('rescheduling needs a reason, and only Operations sees the actions', async () => {
  const { unmount } = app(<AppointmentsPage />, ['CS']);
  await pickDay('2026-12-20');
  await screen.findByRole('list', { name: 'Visits' });
  expect(screen.queryByRole('button', { name: /Actions for the visit/ })).toBeNull();
  unmount();
  app(<AppointmentsPage />, ['Ops']);
  await pickDay('2026-12-20');
  await userEvent.click((await screen.findAllByRole('button', { name: /Actions for the visit/ }))[0]!);
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Move' }));
  expect(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Move' })).toBeDisabled();
});

test('a possible duplicate warns after the request is created, and does not block it', async () => {
  app(<NewRequest />, ['CS']);
  await userEvent.click(await screen.findByRole('combobox', { name: /^Car/ }));
  await userEvent.click(within(await screen.findByRole('listbox')).getAllByRole('option')[0]!);
  await userEvent.click(await screen.findByRole('checkbox', { name: /Tow/ }));
  await userEvent.type(screen.getByLabelText(/What is needed/), 'Brake check');
  await userEvent.type(screen.getByLabelText(/^Address/), 'Smouha');
  await userEvent.click(screen.getByRole('button', { name: 'Create request' }));
  expect(await screen.findByRole('heading', { name: 'Request created' })).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent('A similar request may already exist');
  expect(screen.getByRole('link', { name: 'Open the request' })).toBeVisible();
  expect(sent.find((s) => s.path.endsWith('/requests'))!.body).toMatchObject({
    priority: 'scheduled',
    method: 'undecided',
    address: 'Smouha',
  });
});

test('a request needs a car, a service, the need and a place before it is sent', async () => {
  app(<NewRequest />, ['CS']);
  await userEvent.click(await screen.findByRole('button', { name: 'Create request' }));
  expect(await screen.findByText('Fill in the highlighted fields.')).toBeVisible();
  expect(sent).toEqual([]);
});
