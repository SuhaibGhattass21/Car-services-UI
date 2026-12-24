import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { feeIds } from '@/mocks/fees';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { FeesPage } from './fees-page';

const app = (id: string, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <FeesPage id={id} />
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

test('publish appears only for an approved revision, and only to Operations', async () => {
  const { unmount } = app(feeIds.draft, ['Ops']);
  await screen.findByText('Waiting for Finance to review');
  expect(screen.queryByRole('button', { name: 'Publish to the customer' })).toBeNull();
  unmount();
  const second = app(feeIds.approved, ['Finance']);
  await screen.findByText(/Approved. Operations publishes it next/);
  expect(screen.queryByRole('button', { name: 'Publish to the customer' })).toBeNull();
  second.unmount();
  app(feeIds.approved, ['Ops']);
  expect(await screen.findByRole('button', { name: 'Publish to the customer' })).toBeVisible();
});

test('Finance approves a draft; the dialog states the amount, deposit, revision and version', async () => {
  app(feeIds.draft, ['Finance']);
  await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getAllByText(/EGP/).length).toBeGreaterThanOrEqual(2);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Approve' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/review'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/review'))!.body).toEqual({ decision: 'approve' });
});

test('a returned offer shows both sets of values side by side', async () => {
  app(feeIds.returned, ['Ops']);
  const proposed = await screen.findByRole('heading', { name: 'Proposed', level: 3 });
  const returned = screen.getByRole('heading', { name: 'Returned with', level: 3 });
  expect(proposed).toBeVisible();
  expect(returned).toBeVisible();
  expect(await screen.findByText('Distance was over-counted')).toBeVisible();
  const columns = proposed.parentElement!.parentElement!;
  expect(within(columns).getAllByText('Tow, first 10 km')).toHaveLength(2);
  expect(within(proposed.parentElement!).getByText(/200\.00/)).toBeVisible();
  expect(within(returned.parentElement!).getByText(/150\.00/)).toBeVisible();
});

test('returning needs a reason and sends the changed values', async () => {
  app(feeIds.draft, ['Finance']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Return with changes' }));
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: 'Return with changes' });
  expect(confirm).toBeDisabled();
  await userEvent.type(await within(dialog).findByLabelText(/Reason/), 'Night call-out too high');
  const amount = await within(dialog).findByLabelText(/Amount \(pounds\) 2/);
  await userEvent.clear(amount);
  await userEvent.type(amount, '50');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/review'))).toBe(true));
  const body = sent.find((s) => s.path.endsWith('/review'))!.body as {
    charges: { amount: number }[];
    reason: string;
  };
  expect(body.reason).toBe('Night call-out too high');
  expect(body.charges.map((c) => c.amount)).toEqual([15000, 5000]);
});

test('a zero charge can be published', async () => {
  app(feeIds.zero, ['Ops']);
  expect(await screen.findAllByText('Zero charge')).not.toHaveLength(0);
  await userEvent.click(await screen.findByRole('button', { name: 'Publish to the customer' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Zero charge')).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Publish to the customer' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/publish'))).toBe(true));
});

test('Operations proposes the first charge: zero items and a zero deposit are allowed, a policy is required', async () => {
  app(feeIds.empty, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'Propose a charge' }));
  const dialog = await screen.findByRole('dialog');
  const send = within(dialog).getByRole('button', { name: 'Send for review' });
  expect(send).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/^Deposit/), '0');
  expect(send).toBeDisabled();
  await userEvent.click(await within(dialog).findByRole('combobox', { name: /Pricing policy/ }));
  await userEvent.click(within(await screen.findByRole('listbox')).getAllByRole('option')[0]!);
  expect(send).toBeEnabled();
  await userEvent.click(send);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/offers'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/offers'))!.body).toMatchObject({
    purpose: 'initial',
    fees: [],
    deposit: 0,
  });
});

test('the page says the customer accepts in the app', async () => {
  app(feeIds.draft, ['Ops']);
  expect(await screen.findByText(/customer accepts the charge in the app/)).toBeVisible();
});
