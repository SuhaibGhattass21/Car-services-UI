import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { askedOffers, partIds } from '@/mocks/procurement';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { PartPage, PartsPage } from './parts';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  askedOffers.n = 0;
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
const confirm = async (name: string) => {
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name })
      .find((b) => b.textContent === name)!,
  );
};

test('the list says nothing may be bought before the customer approves', async () => {
  app(<PartsPage />, ['Technical']);
  expect(await screen.findByText('Front brake pads')).toBeVisible();
  expect(screen.getByRole('note')).toHaveTextContent(
    'Nothing may be bought before the customer approves the quote.',
  );
});

test('offers sit in one table with cost, quantity and validity, an expired one marked', async () => {
  app(<PartPage id={partIds.sourcing} />, ['Proc']);
  const table = await screen.findByRole('table', { name: 'Offers' });
  expect(await within(table).findAllByRole('row')).toHaveLength(3);
  expect(within(table).getByText('Expired')).toBeVisible();
  expect(within(table).getAllByText(/EGP|ج\.م/).length).toBeGreaterThan(0);
});

test('Technical never receives a cost: no offers are asked for and none is shown', async () => {
  app(<PartPage id={partIds.sourcing} />, ['Technical']);
  expect(await screen.findByText(/Costs are Procurement’s/)).toBeVisible();
  expect(screen.queryByRole('table', { name: 'Offers' })).toBeNull();
  expect(askedOffers.n).toBe(0);
});

test('unavailable puts a hold on the work order; available releases only that hold', async () => {
  const first = app(<PartPage id={partIds.sourcing} />, ['Proc']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Mark as unavailable' }));
  expect(await screen.findByText(/holds the work order/)).toBeVisible();
  await confirm('Mark as unavailable');
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/availability'))?.body).toEqual({ state: 'unavailable' }),
  );
  first.unmount();
  sent.length = 0;
  app(<PartPage id={partIds.sourcing} />, ['Proc']);
  await userEvent.click((await screen.findAllByRole('radio', { name: /Choose/ }))[0]!);
  await userEvent.click(screen.getAllByRole('button', { name: 'Mark as available' })[0]!);
  expect(await screen.findByText(/releases only the hold that this request placed/)).toBeVisible();
  await confirm('Mark as available');
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/availability'))?.body).toMatchObject({
      state: 'available',
      offer: expect.any(String),
    }),
  );
});

test('only Technical requests a part', async () => {
  const first = app(<PartsPage />, ['Proc']);
  await screen.findByText('Front brake pads');
  expect(screen.queryByRole('button', { name: 'Request a part' })).toBeNull();
  first.unmount();
  app(<PartsPage />, ['Technical']);
  expect(await screen.findByRole('button', { name: 'Request a part' })).toBeVisible();
});
