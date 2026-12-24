import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { boardIds, eligibleRequests } from '@/mocks/dispatch';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { DispatchBoard } from './dispatch-board';

const app = (roles = ['Ops']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <DispatchBoard />
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  eligibleRequests.length = 0;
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
const pick = async (ref: string) =>
  userEvent.click(await screen.findByRole('button', { name: new RegExp(ref) }));

test('waiting jobs are grouped by district with the hazard job first', async () => {
  app();
  await screen.findByText('Alexandria East');
  const east = screen.getByText('Alexandria East').closest('div')!;
  const buttons = within(east).getAllByRole('button');
  expect(buttons[0]).toHaveTextContent('JOB-2026-000203');
  expect(buttons[0]).toHaveTextContent('Road hazard');
  expect(buttons[1]).toHaveTextContent('JOB-2026-000201');
  expect(screen.getByText('Alexandria West')).toBeVisible();
});

test('only teams of the job’s own district are asked for and shown', async () => {
  app();
  await pick('JOB-2026-000201');
  expect(await screen.findByText('East 2')).toBeVisible();
  expect(eligibleRequests).toEqual([`${boardIds.east}?${boardIds.jobEast}`]);
});

test('no local team shows "Waiting for a team in …" with the ETA action, and nobody from elsewhere', async () => {
  app();
  await pick('JOB-2026-000202');
  expect(await screen.findByText('Waiting for a team in Alexandria West')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Record a delay or update the ETA' })).toBeVisible();
  expect(screen.queryByText('East 2')).toBeNull();
  expect(eligibleRequests).toEqual([`${boardIds.west}?${boardIds.jobWest}`]);
});

test('sending needs the ETA, a starting point and every readiness item', async () => {
  app();
  await pick('JOB-2026-000201');
  await userEvent.click(await screen.findByRole('button', { name: 'Choose this team' }));
  expect(screen.getByText('Chosen, waiting for the team to accept')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  const dialog = await screen.findByRole('dialog');
  const send = within(dialog).getByRole('button', { name: 'Send' });
  expect(send).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/^ETA/), '2026-12-21T12:00');
  await userEvent.type(within(dialog).getByLabelText(/Starting point/), 'Smouha');
  for (const name of [/crew is confirmed/, /vehicle is ready/])
    await userEvent.click(within(dialog).getByRole('checkbox', { name }));
  expect(send).toBeDisabled();
  await userEvent.click(within(dialog).getByRole('checkbox', { name: /equipment is loaded/ }));
  expect(send).toBeEnabled();
  await userEvent.click(send);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/dispatch'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/dispatch'))!.body).toMatchObject({
    origin: 'Smouha',
    eta: '2026-12-21T10:00:00.000Z',
    readiness: { crew: true, vehicle: true, equipment: true },
  });
});

test('a team taken in the meantime gives a clear conflict', async () => {
  server.use(
    http.post('*/api/v1/jobs/:id/dispatch', () =>
      HttpResponse.json({ code: 'team_taken', message: 'x' }, { status: 409 }),
    ),
  );
  app();
  await pick('JOB-2026-000201');
  await userEvent.click(await screen.findByRole('button', { name: 'Choose this team' }));
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.type(within(dialog).getByLabelText(/^ETA/), '2026-12-21T12:00');
  await userEvent.type(within(dialog).getByLabelText(/Starting point/), 'Smouha');
  for (const name of [/crew is confirmed/, /vehicle is ready/, /equipment is loaded/])
    await userEvent.click(within(dialog).getByRole('checkbox', { name }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Send' }));
  expect(await screen.findByText('Someone else acted on this first')).toBeVisible();
});

test('a failed attempt stays in the history with its reason', async () => {
  app();
  const attempts = await screen
    .findByRole('region', { name: 'Attempts' })
    .catch(() => screen.getByText('Attempts').closest('section')!);
  expect(await within(attempts).findByText('Failed')).toBeVisible();
  expect(within(attempts).getByText('Why it failed: Truck broke down')).toBeVisible();
});

test('Fleet can read the board but not send', async () => {
  app(['Fleet']);
  await pick('JOB-2026-000201');
  expect(await screen.findByText('East 2')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Choose this team' })).toBeNull();
});
