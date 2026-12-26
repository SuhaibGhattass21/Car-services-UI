import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { customerIds } from '@/mocks/customers';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ContactsPage, FollowUpsPage } from './interactions';
import { QuickContact } from './quick-contact';

let path = '/finance/payments';
vi.mock('next/navigation', async () => ({
  ...(await import('@/mocks/navigation')),
  usePathname: () => path,
}));
const app = (ui: React.ReactElement, roles = ['CS']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  path = '/finance/payments';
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

test('the C key opens the entry from any page, and the entry knows the customer on screen', async () => {
  path = `/customers/${customerIds.karim}`;
  const user = userEvent.setup();
  app(<QuickContact />);
  await user.keyboard('c');
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('this customer')).toBeVisible();
  await user.type(within(dialog).getByLabelText(/^What was said/), 'Asked for a call');
  await user.type(within(dialog).getByLabelText(/^Outcome/), 'Will call at 5');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Log a contact' })
      .find((b) => b.textContent === 'Log a contact')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/interactions'))?.body).toMatchObject({
      customer: customerIds.karim,
      summary: 'Asked for a call',
      visibility: 'related',
    }),
  );
  expect(sent.find((s) => s.path.endsWith('/interactions'))!.body).not.toHaveProperty('job');
});

test('typing the letter c in a field does not open the entry', async () => {
  const user = userEvent.setup();
  app(
    <>
      <input aria-label="note" />
      <QuickContact />
    </>,
  );
  await user.type(screen.getByLabelText('note'), 'cc');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('the entry on a job page is about that job', async () => {
  path = '/jobs/00000000-0000-4000-8000-000000020001';
  app(<QuickContact />);
  await userEvent.click(screen.getByRole('button', { name: 'Log a contact' }));
  expect(await screen.findByText('this job')).toBeVisible();
});

test('team notes are marked as such and say that only staff see them', async () => {
  app(<ContactsPage customer={customerIds.karim} />);
  const note = (await screen.findByText('Customer was upset about waiting')).closest('li')!;
  expect(within(note).getByText('Only staff see this')).toBeVisible();
  expect(within(note).getByText('Team note')).toBeVisible();
});

test('a completed follow-up leaves the list', async () => {
  const user = userEvent.setup();
  app(<FollowUpsPage />);
  const row = (await screen.findByText('Asked about the quote')).closest('li')!;
  await user.click(within(row).getByRole('button', { name: 'Complete' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/Outcome/), 'Called, quote accepted');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Complete' })
      .find((b) => b.textContent === 'Complete')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/complete'))?.body).toEqual({
      outcome: 'Called, quote accepted',
    }),
  );
  await waitFor(() => expect(screen.queryByText('Asked about the quote')).toBeNull());
  expect(await screen.findByText('Nothing is waiting to be followed up.')).toBeVisible();
});

test('Finance sees no entry button', () => {
  app(<QuickContact />, ['Finance']);
  expect(screen.queryByRole('button', { name: 'Log a contact' })).toBeNull();
});
