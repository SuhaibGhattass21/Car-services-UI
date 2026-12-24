import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { AccessPage } from './access-page';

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

async function openRole() {
  renderApp(<AccessPage />);
  await userEvent.click(await screen.findByRole('button', { name: /Operations officer/ }));
  return screen.findByRole('group', { name: 'jobs' });
}

test('a role’s permissions are grouped by module with their scope', async () => {
  await openRole();
  expect(screen.getByRole('group', { name: 'tasks' })).toBeVisible();
  expect(screen.getByRole('checkbox', { name: /GET \/jobs · Their department/ })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: /GET \/requests/ })).not.toBeChecked();
});

test('nothing to review until something changes', async () => {
  await openRole();
  expect(screen.getByRole('button', { name: 'Review changes' })).toBeDisabled();
});

test('the summary equals the change that is sent, a reason is required, and sign-out is announced', async () => {
  await openRole();
  await userEvent.click(screen.getByRole('checkbox', { name: /GET \/requests/ }));
  await userEvent.click(screen.getByRole('checkbox', { name: /GET \/jobs/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Review changes' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('GET /requests')).toBeVisible();
  expect(within(dialog).getByText('GET /jobs')).toBeVisible();
  expect(within(dialog).getByText(/signed out/)).toBeVisible();
  const save = within(dialog).getByRole('button', { name: 'Save permissions' });
  expect(save).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Move requests to Ops');
  await userEvent.click(save);
  await waitFor(() => expect(sent.filter((s) => s.path.includes('/permissions'))).toHaveLength(1));
  const body = sent.find((s) => s.path.includes('/permissions'))!.body as {
    grants: string[];
    reason: string;
  };
  expect(body.reason).toBe('Move requests to Ops');
  expect([...body.grants].sort()).toEqual([
    '00000000-0000-4000-8000-000000009202',
    '00000000-0000-4000-8000-000000009203',
  ]);
});
