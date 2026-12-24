import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expenseIds } from '@/mocks/billing';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ExpensePage, ExpensesPage } from './expenses';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['Finance']) =>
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

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole('button', { name: 'Record an expense' }));
  return screen.findByRole('dialog');
};

test('job cost or company cost is chosen first and cannot change', async () => {
  const user = userEvent.setup();
  app(<ExpensesPage />);
  const dialog = await open(user);
  expect(within(dialog).queryByLabelText(/^Payee/)).toBeNull();
  await user.click(within(dialog).getByRole('radio', { name: 'Company cost' }));
  expect(within(dialog).getByRole('radio', { name: 'Job cost' })).toBeDisabled();
  expect(within(dialog).getByLabelText(/^Payee/)).toBeVisible();
});

test('a company cost cannot carry a job', async () => {
  const user = userEvent.setup();
  app(<ExpensesPage />);
  const dialog = await open(user);
  await user.click(within(dialog).getByRole('radio', { name: 'Company cost' }));
  expect(within(dialog).queryByLabelText(/^Job id/)).toBeNull();
  expect(within(dialog).getByText(/never charged to a customer and carries no job/)).toBeVisible();
  await user.type(within(dialog).getByLabelText(/^Payee/), 'Cleaning Co');
  await user.selectOptions(
    within(dialog).getByLabelText(/^Category/),
    await within(dialog).findByRole('option', { name: 'Cleaning' }),
  );
  await user.type(within(dialog).getByLabelText(/^Amount/), '300');
  await user.type(within(dialog).getByLabelText(/^Incurred/), '2026-12-22');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Record an expense' })
      .find((b) => b.textContent === 'Record an expense')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/expenses'))?.body).toMatchObject({
      payee: 'Cleaning Co',
      amount: 30_000,
    }),
  );
  expect(sent.find((s) => s.path.endsWith('/expenses'))!.body).not.toHaveProperty('job');
});

test('a repeated document number warns', async () => {
  const user = userEvent.setup();
  app(<ExpensesPage />);
  await screen.findByText('Delta Garage');
  const dialog = await open(user);
  await user.click(within(dialog).getByRole('radio', { name: 'Company cost' }));
  await user.type(within(dialog).getByLabelText(/^Document number/), 'inv77');
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    /already on another expense: Delta Garage/,
  );
});

test('the manager approves; Finance only disputes; both can see it is provisional while a draft', async () => {
  const user = userEvent.setup();
  const first = app(<ExpensePage id={expenseIds.draft} />);
  expect(await screen.findAllByText('Provisional')).not.toHaveLength(0);
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'More actions' }));
  expect(await screen.findByRole('menuitem', { name: 'Dispute' })).toBeVisible();
  expect(screen.queryByRole('menuitem', { name: 'Void' })).toBeNull();
  first.unmount();
  app(<ExpensePage id={expenseIds.draft} />, ['FinanceManager']);
  await user.click(await screen.findByRole('button', { name: 'Approve' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Approve' })
      .find((b) => b.textContent === 'Approve')!,
  );
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/approve'))).toBe(true));
});

test('voiding needs a reason and is only for an unapproved expense', async () => {
  const user = userEvent.setup();
  app(<ExpensePage id={expenseIds.draft} />, ['FinanceManager']);
  await user.click(await screen.findByRole('button', { name: 'More actions' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Void' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Void' })
    .find((b) => b.textContent === 'Void')!;
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/Reason/), 'Entered twice');
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/void'))?.body).toEqual({ reason: 'Entered twice' }),
  );
});
