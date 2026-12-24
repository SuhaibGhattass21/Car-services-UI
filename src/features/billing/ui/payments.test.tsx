import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { PaymentsPage } from './payments-page';

const app = (roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <PaymentsPage />
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
const gets: string[] = [];
beforeEach(() => {
  sent.length = 0;
  gets.length = 0;
  server.events.on('request:start', async ({ request }) => {
    const path = new URL(request.url).pathname;
    if (request.method === 'GET') gets.push(path);
    else
      sent.push({
        path,
        body: await request
          .clone()
          .json()
          .catch(() => null),
      });
  });
});
afterEach(() => server.events.removeAllListeners());

const review = async (index: number) => {
  const buttons = await screen.findAllByRole('button', { name: 'Review' });
  await userEvent.click(buttons[index]!);
  return screen.findByRole('dialog');
};

test('pending payments are queued, checked ones listed apart', async () => {
  app(['Finance']);
  const pending = await screen.findByRole('region', { name: 'Waiting to be checked' });
  expect(within(pending).getAllByRole('listitem')).toHaveLength(3);
  expect(within(screen.getByRole('region', { name: 'Checked' })).getAllByRole('listitem')).toHaveLength(1);
});

test('the review shows the entered details beside the proof', async () => {
  app(['Finance']);
  const drawer = await review(0);
  expect(within(drawer).getByRole('heading', { name: 'As entered' })).toBeVisible();
  expect(within(drawer).getByRole('heading', { name: 'Proof' })).toBeVisible();
  expect(within(drawer).getByText('IP-1001')).toBeVisible();
  expect(within(drawer).getByText('Karim Adel')).toBeVisible();
});

test('the same reference twice warns and needs a deliberate decision', async () => {
  app(['Finance']);
  const drawer = await review(1);
  expect(within(drawer).getByRole('alert')).toHaveTextContent(/IP-SAME was also used on another payment/);
  const verify = within(drawer).getByRole('button', { name: 'Verify payment' });
  expect(verify).toBeDisabled();
  await userEvent.click(within(drawer).getByRole('checkbox', { name: /not a repeated payment/ }));
  expect(verify).toBeEnabled();
});

test('verifying states the amount and version, and sends the verification', async () => {
  app(['Finance']);
  const drawer = await review(0);
  await userEvent.click(within(drawer).getByRole('button', { name: 'Verify payment' }));
  const dialog = (await screen.findAllByRole('dialog')).at(-1)!;
  expect(within(dialog).getByText(/100\.00/)).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Verify payment' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/verify'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/verify'))!.body).toEqual({ decision: 'verify' });
});

test('rejecting needs a reason', async () => {
  app(['Finance']);
  const drawer = await review(0);
  await userEvent.click(within(drawer).getByRole('button', { name: 'Reject payment' }));
  const dialog = (await screen.findAllByRole('dialog')).at(-1)!;
  const confirm = within(dialog).getByRole('button', { name: 'Reject payment' });
  expect(confirm).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Amount does not match the bank');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/verify'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/verify'))!.body).toEqual({
    decision: 'reject',
    reason: 'Amount does not match the bank',
  });
});

test('a cashier records cash only and never reads the payment list', async () => {
  app(['Cashier']);
  await screen.findByText('Cashiers record cash payments only.');
  expect(screen.queryByLabelText(/^Method/)).toBeNull();
  expect(screen.queryByLabelText(/Transaction reference/)).toBeNull();
  await userEvent.type(screen.getByLabelText(/Request id/), '00000000-0000-4000-8000-000000010004');
  await userEvent.type(screen.getByLabelText(/^Amount/), '250');
  await userEvent.type(screen.getByLabelText(/Paid by/), 'Karim Adel');
  await userEvent.type(screen.getByLabelText(/^Received/), '2026-12-20T10:00');
  await userEvent.click(screen.getByRole('button', { name: 'Record payment' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/payments'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/payments'))!.body).toMatchObject({
    method: 'cash',
    amount: 25000,
    payer: 'Karim Adel',
  });
  expect(gets.some((g) => g.endsWith('/payments'))).toBe(false);
});

test('InstaPay needs a reference and a proof before it is sent', async () => {
  app(['Finance']);
  await userEvent.selectOptions(await screen.findByLabelText(/^Method/), 'instapay');
  await userEvent.type(screen.getByLabelText(/Request id/), 'r');
  await userEvent.type(screen.getByLabelText(/^Amount/), '100');
  await userEvent.type(screen.getByLabelText(/Paid by/), 'X');
  await userEvent.type(screen.getByLabelText(/^Received/), '2026-12-20T10:00');
  await userEvent.click(screen.getByRole('button', { name: 'Record payment' }));
  expect(await screen.findByText('InstaPay needs the reference and a proof.')).toBeVisible();
  expect(sent.filter((s) => s.path.endsWith('/payments'))).toEqual([]);
});

test('a refused verification names what blocks it', async () => {
  server.use(
    http.post('*/api/v1/payments/:id/verify', () =>
      HttpResponse.json({ code: 'x', message: 'x', errors: ['allocation_missing:Finance'] }, { status: 422 }),
    ),
  );
  app(['Finance']);
  const drawer = await review(0);
  await userEvent.click(within(drawer).getByRole('button', { name: 'Verify payment' }));
  await userEvent.click(
    within((await screen.findAllByRole('dialog')).at(-1)!).getByRole('button', { name: 'Verify payment' }),
  );
  expect(await screen.findByText(/Owned by Finance/)).toBeVisible();
});
