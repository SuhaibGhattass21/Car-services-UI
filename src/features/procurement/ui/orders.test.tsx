import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { orderIds } from '@/mocks/procurement';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { OrderPage, OrdersPage } from './orders';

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

test('the two kinds are told apart in the list', async () => {
  app(<OrdersPage />, ['Proc']);
  expect(await screen.findAllByText('For a job')).not.toHaveLength(0);
  expect(screen.getByText('For the company')).toBeVisible();
});

test('the kind is chosen first and cannot change once chosen', async () => {
  const user = userEvent.setup();
  app(<OrdersPage />, ['Proc']);
  await user.click(await screen.findByRole('button', { name: 'New order' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).queryByLabelText(/^Supplier/)).toBeNull();
  await user.click(within(dialog).getByRole('radio', { name: 'For the company' }));
  expect(within(dialog).getByRole('radio', { name: 'For a job' })).toBeDisabled();
  expect(within(dialog).queryByLabelText(/Job id/)).toBeNull();
  expect(within(dialog).queryByLabelText(/Quote line id/)).toBeNull();
});

test('a job order shows its three gates; an internal one never shows a customer or a quote', async () => {
  const first = app(<OrderPage id={orderIds.approved} />, ['Proc']);
  const gates = await screen.findByRole('list', { name: 'Gates before ordering' });
  expect(within(gates).getByText('Customer approval')).toBeVisible();
  expect(within(gates).getByText('Deposit')).toBeVisible();
  expect(within(gates).getByText('Authorisation')).toBeVisible();
  first.unmount();
  app(<OrderPage id={orderIds.internal} />, ['Proc']);
  expect(await screen.findByText(/never charged to a customer/)).toBeVisible();
  expect(screen.queryByText('Customer approval')).toBeNull();
  expect(document.body).not.toHaveTextContent(/quote/i);
});

test('ordering with one gate open is refused and names it', async () => {
  server.use(
    http.post('*/api/v1/purchases/:id/order', () =>
      HttpResponse.json({ code: 'blocked', message: 'x', errors: ['deposit:Finance'] }, { status: 422 }),
    ),
  );
  app(<OrderPage id={orderIds.approved} />, ['Proc']);
  await userEvent.click(await screen.findByRole('button', { name: 'Place the order' }));
  await confirm('Place the order');
  expect(await screen.findByText(/The deposit is not verified yet · Finance/)).toBeVisible();
  const gates = screen.getByRole('list', { name: 'Gates before ordering', hidden: true });
  await waitFor(() => expect(within(gates).getByText('Open')).toBeVisible());
});

test('the manager authorises from the manager view with cost before review; Proc does not authorise', async () => {
  const first = app(<OrderPage id={orderIds.draftJob} />, ['Proc']);
  await screen.findByText('Brake pads');
  expect(screen.queryByRole('button', { name: 'Authorise' })).toBeNull();
  first.unmount();
  app(<OrderPage id={orderIds.draftJob} />, ['ProcManager']);
  expect(await screen.findByRole('heading', { name: 'For your review' })).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Authorise' }));
  await confirm('Authorise');
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/authorize'))).toBe(true));
});

test('a revision says that a higher cost or a substitute reopens the approval and whose', async () => {
  app(<OrderPage id={orderIds.draftJob} />, ['Proc']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Revise' }));
  expect(
    await screen.findByText(
      /reopens the approval. The Procurement manager and the customer must approve it again/,
    ),
  ).toBeVisible();
});
