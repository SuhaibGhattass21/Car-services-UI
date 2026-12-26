import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { teamIds } from '@/mocks/dispatch';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { TeamsPage } from './teams-page';

const app = () =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Ops'], permissions: [], expires_at: '' }}>
      <TeamsPage />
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
const menu = async (team: string, item: string) => {
  await userEvent.click(await screen.findByRole('button', { name: `Actions for ${team}` }));
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
};

test('teams are grouped by district with their status, skills and crew', async () => {
  app();
  const east = await screen.findByRole('region', { name: 'Alexandria East' });
  expect(within(east).getByText('East 1')).toBeVisible();
  expect(within(east).getByText('Busy')).toBeVisible();
  expect(within(east).getByText('Skills: Towing, Battery')).toBeVisible();
  expect(within(east).getAllByRole('listitem').length).toBeGreaterThanOrEqual(3);
  expect(within(east).getByText('Not active now')).toBeVisible();
  expect(screen.getByRole('region', { name: 'Alexandria West' })).toBeVisible();
});

test('a status change needs a reason and sends it', async () => {
  app();
  await menu('East 1', 'Change status');
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: 'Change status' });
  expect(confirm).toBeDisabled();
  await userEvent.selectOptions(within(dialog).getByLabelText(/New status/), 'returning');
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'On the way back');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/availability'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/availability'))!.body).toEqual({
    status: 'returning',
    reason: 'On the way back',
  });
});

test('a busy team cannot be set to available while work is open: the refusal names the work', async () => {
  server.use(
    http.post('*/api/v1/teams/:id/availability', () =>
      HttpResponse.json(
        { code: 'open_work', message: 'x', errors: ['open_job:Operations'] },
        { status: 422 },
      ),
    ),
  );
  app();
  await menu('East 1', 'Change status');
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/only after the work it holds is accounted for/)).toBeVisible();
  await userEvent.selectOptions(within(dialog).getByLabelText(/New status/), 'available');
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Finished');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Change status' }));
  expect(await screen.findByText('This cannot go ahead yet')).toBeVisible();
  expect(screen.getByText(/Owned by Operations/)).toBeVisible();
});

test('a scheduling conflict names the other assignment', async () => {
  server.use(
    http.post('*/api/v1/teams/:id/members', () =>
      HttpResponse.json(
        { code: 'schedule_conflict', message: 'x', errors: ['conflict:West 1 (09:00 to 17:00)'] },
        { status: 422 },
      ),
    ),
  );
  app();
  await menu('East 1', 'Add a member');
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(await within(dialog).findByRole('combobox', { name: /Person/ }));
  await userEvent.click(within(await screen.findByRole('listbox')).getAllByRole('option')[0]!);
  await userEvent.type(within(dialog).getByLabelText(/^From/), '2026-12-21T09:00');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Add a member' }));
  expect(await screen.findByText('Clashes with West 1 (09:00 to 17:00)')).toBeVisible();
});

test('moving a district needs the district and the moment it starts', async () => {
  app();
  await menu('East 1', 'Move to another district');
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: 'Move to another district' });
  expect(confirm).toBeDisabled();
  await userEvent.click(await within(dialog).findByRole('combobox', { name: /District/ }));
  await userEvent.click(within(await screen.findByRole('listbox')).getAllByRole('option')[1]!);
  await userEvent.type(within(dialog).getByLabelText(/^From/), '2026-12-25T00:00');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/district'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/district'))!.body).toMatchObject({
    starts: '2026-12-24T22:00:00.000Z',
  });
});

test('a new team needs a district and a name', async () => {
  app();
  await userEvent.click(await screen.findByRole('button', { name: 'Add a team' }));
  await userEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: 'Add a team' }),
  );
  expect((await screen.findAllByText('This field is required.')).length).toBe(2);
  expect(sent).toEqual([]);
  void teamIds;
});
