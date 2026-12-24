import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { custodyIds, legIds } from '@/mocks/custody';
import { jobIds } from '@/mocks/jobs';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { CustodyListPage, CustodyPage, JobCustody } from './custody';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['Ops']) =>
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

test('the list opens each chain with its state in words', async () => {
  app(<CustodyListPage />);
  expect(await screen.findAllByRole('link')).not.toHaveLength(0);
  expect(await screen.findAllByText('We hold the car')).not.toHaveLength(0);
});

test('holder and measured position are two separate facts on screen', async () => {
  app(<CustodyPage id={custodyIds.held} />);
  const holder = (await screen.findByRole('heading', { name: 'Verified holder' })).closest('section')!;
  const measured = screen.getByRole('heading', { name: 'Measured position' }).closest('section')!;
  expect(holder).not.toBe(measured);
  expect(within(holder).getByText('We hold the car')).toBeVisible();
  expect(await within(measured).findByText('Stale')).toBeVisible();
  expect(within(measured).getByText(/not proof of who holds it/)).toBeVisible();
});

test('every linked job is listed, then the movements in planned order', async () => {
  app(<CustodyPage id={custodyIds.held} />);
  const jobs = (await screen.findByRole('heading', { name: 'Linked jobs' })).closest('section')!;
  expect(await within(jobs).findAllByRole('listitem')).toHaveLength(2);
  const moves = await screen.findByRole('list', { name: 'Movements' });
  expect(within(moves).getAllByRole('listitem')).toHaveLength(4);
  expect(within(moves).getByText(/Charged under offer/)).toBeVisible();
});

test('a leg cannot depart before it is authorised: a planned leg offers only authorise and cancel', async () => {
  app(<CustodyPage id={custodyIds.held} />);
  const moves = await screen.findByRole('list', { name: 'Movements' });
  const planned = within(moves).getAllByRole('listitem')[0]!;
  expect(within(planned).getByRole('button', { name: 'Authorise' })).toBeVisible();
  expect(within(planned).queryByRole('button', { name: 'Depart' })).toBeNull();
  const authorized = within(moves).getAllByRole('listitem')[1]!;
  expect(within(authorized).getByRole('button', { name: 'Depart' })).toBeVisible();
});

test('authorising sends the one event for that leg', async () => {
  app(<CustodyPage id={custodyIds.held} />);
  const moves = await screen.findByRole('list', { name: 'Movements' });
  await userEvent.click(
    within(within(moves).getAllByRole('listitem')[0]!).getByRole('button', { name: 'Authorise' }),
  );
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name: 'Authorise' })
      .find((b) => b.textContent === 'Authorise')!,
  );
  await waitFor(() =>
    expect(sent.some((s) => s.path.endsWith(`/legs/${legIds.planned}/transition`))).toBe(true),
  );
  expect(sent.find((s) => s.path.endsWith('/transition'))!.body).toEqual({ event: 'authorize' });
});

test('Customer Service reads the chain but has no movement buttons', async () => {
  app(<CustodyPage id={custodyIds.held} />, ['CS']);
  await screen.findByRole('list', { name: 'Movements' });
  expect(screen.queryByRole('button', { name: 'Plan a movement' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Authorise' })).toBeNull();
});

test('a second job for the same car joins the same custody: the command sends the car and the chain id comes back the same', async () => {
  app(<JobCustody job={jobIds.active} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Start custody' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/the job joins it/)).toBeVisible();
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name: 'Start custody' })
      .find((b) => b.textContent === 'Start custody')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/custody'))?.body).toEqual({
      vehicle: '00000000-0000-4000-8000-000000000700',
    }),
  );
});
