import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { PeopleAccess } from './people-access';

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

test('an invitation needs a login and an email and promises no default password', async () => {
  renderApp(<PeopleAccess />);
  expect(await screen.findByText(/no default password/)).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }));
  expect((await screen.findAllByText('This field is required.')).length).toBe(2);
  await userEvent.type(screen.getByLabelText(/^Login/), 'mona.h');
  await userEvent.type(screen.getByLabelText(/^Email/), 'mona@example.test');
  await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toEqual({ login: 'mona.h', email: 'mona@example.test', kind: 'staff' });
});

test('an acting manager is marked "ordinary approvals only", and one outside its period is inactive', async () => {
  renderApp(<PeopleAccess />);
  const section = (await screen.findByRole('heading', { name: 'Acting managers' })).closest('section')!;
  const rows = await within(section).findAllByRole('listitem');
  expect(rows).toHaveLength(2);
  expect(within(rows[0]!).getByText('Ordinary approvals only')).toBeVisible();
  expect(within(rows[0]!).getByText('Not active')).toBeVisible();
  expect(within(rows[1]!).getByText('Active')).toBeVisible();
});

test('disabling names what happens and needs a reason', async () => {
  renderApp(<PeopleAccess />);
  const section = (await screen.findByRole('heading', { name: 'Disable access' })).closest('section')!;
  await userEvent.click(await within(section).findByRole('combobox'));
  await userEvent.click(within(await screen.findByRole('listbox')).getAllByRole('option')[0]!);
  const trigger = within(section).getByRole('button', { name: 'Disable access' });
  await waitFor(() => expect(trigger).toBeEnabled());
  await userEvent.click(trigger);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getAllByText(/signed out everywhere at once/).length).toBeGreaterThan(0);
  const confirm = within(dialog).getByRole('button', { name: 'Disable access' });
  expect(confirm).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Left the company');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.includes('/disable'))).toBe(true));
  expect(sent.find((s) => s.path.includes('/disable'))!.path).toContain(
    '00000000-0000-4000-8000-000000000300',
  );
  expect(sent.find((s) => s.path.includes('/disable'))!.body).toEqual({ reason: 'Left the company' });
});
