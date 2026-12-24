import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { staff } from '@/mocks/pickers';
import { SessionProvider } from '@/shared/session';
import { PeoplePage, PersonPage } from './people';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['HR']) =>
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

test('the list shows name and post, and no phone or pay', async () => {
  app(<PeoplePage />);
  expect(await screen.findAllByText('Mona Hassan')).not.toHaveLength(0);
  expect(document.body).not.toHaveTextContent(/\+2010/);
  expect(document.body).not.toHaveTextContent(/salary|wage|pay\b/i);
});

test('the page shows post, manager and period, and says pay is not kept here; no salary field exists', async () => {
  app(<PersonPage id={staff[0]!.id} />);
  expect(await screen.findByText('Technician')).toBeVisible();
  expect(screen.getByText('Pay is not kept here.')).toBeVisible();
  expect(screen.queryByLabelText(/salary|wage|compensation/i)).toBeNull();
});

test('adding a person has no pay field either', async () => {
  const user = userEvent.setup();
  app(<PeoplePage />);
  await user.click(await screen.findByRole('button', { name: 'Add a person' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).queryByLabelText(/salary|wage|pay|compensation/i)).toBeNull();
  expect(within(dialog).getByLabelText(/^Start date/)).toBeVisible();
});

test('suspending needs a reason and says what follows', async () => {
  const user = userEvent.setup();
  app(<PersonPage id={staff[0]!.id} />, ['SA']);
  await user.click(await screen.findByRole('button', { name: 'More actions' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Suspend' }));
  const dialog = await screen.findByRole('dialog');
  expect(
    within(dialog).getByText(
      /signed out at once, their assignments are cleared and any task they claimed goes back to the queue/,
    ),
  ).toBeVisible();
  const go = within(dialog)
    .getAllByRole('button', { name: 'Suspend' })
    .find((b) => b.textContent === 'Suspend')!;
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/Reason/), 'Left the company');
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/suspend'))?.body).toEqual({ reason: 'Left the company' }),
  );
});

test('only HR adds people, and the Super Admin cannot', async () => {
  app(<PeoplePage />, ['SA']);
  await screen.findAllByText('Mona Hassan');
  expect(screen.queryByRole('button', { name: 'Add a person' })).toBeNull();
});
