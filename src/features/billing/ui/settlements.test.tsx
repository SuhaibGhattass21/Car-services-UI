import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settlementIds } from '@/mocks/billing';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { SettlementPage, SettlementsPage } from './settlements';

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

const make = async (user: ReturnType<typeof userEvent.setup>, ref: string, part: string) => {
  await user.click(await screen.findByRole('button', { name: 'New payment' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/^Payee/), 'Alex Parts');
  await user.type(within(dialog).getByLabelText(/^Amount/), part);
  await user.type(within(dialog).getByLabelText(/^Method/), 'bank');
  await user.type(within(dialog).getByLabelText(/^Reference/), ref);
  await user.type(await within(dialog).findByLabelText(/Part for this payment: Alex Parts/), part);
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'New payment' })
      .find((b) => b.textContent === 'New payment')!,
  );
  await waitFor(() =>
    expect(sent.filter((s) => s.path.endsWith('/settlements'))).toHaveLength(ref === 'P1' ? 1 : 2),
  );
};

test('one expense paid in two parts falls twice and is counted as cost once', async () => {
  const user = userEvent.setup();
  app(<SettlementsPage />);
  await make(user, 'P1', '400');
  await make(user, 'P2', '800');
  const posts = sent.filter((s) => s.path.endsWith('/settlements'));
  const first = (posts[0]!.body as { items: { expense: string; amount: number }[] }).items;
  const second = (posts[1]!.body as { items: { expense: string; amount: number }[] }).items;
  expect(first[0]!.expense).toBe(second[0]!.expense);
  expect([first[0]!.amount, second[0]!.amount]).toEqual([40_000, 80_000]);
});

test('the page shows no total owed or paid, because the server owns every total', async () => {
  app(<SettlementsPage />);
  expect(await screen.findByText(/none is shown here yet/)).toBeVisible();
  expect((await screen.findAllByText(/Paid in \d+ parts/)).length).toBeGreaterThan(0);
});

test('approve is the manager’s, pay is Finance’s and needs proof, reverse needs the exception', async () => {
  const user = userEvent.setup();
  const a = app(<SettlementPage id={settlementIds.pending} />, ['Finance']);
  await screen.findAllByText('Alex Parts');
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  a.unmount();
  const b = app(<SettlementPage id={settlementIds.pending} />, ['FinanceManager']);
  await user.click(await screen.findByRole('button', { name: 'Approve' }));
  await user.click(
    within(await screen.findByRole('dialog'))
      .getAllByRole('button', { name: 'Approve' })
      .find((x) => x.textContent === 'Approve')!,
  );
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/approve'))).toBe(true));
  b.unmount();
  const c = app(<SettlementPage id={settlementIds.approved} />, ['Finance']);
  await user.click(await screen.findByRole('button', { name: 'Pay' }));
  const pay = await screen.findByRole('dialog');
  expect(
    within(pay)
      .getAllByRole('button', { name: 'Pay' })
      .find((x) => x.textContent === 'Pay'),
  ).toBeDisabled();
  c.unmount();
  app(<SettlementPage id={settlementIds.paid} />, ['FinanceManager']);
  await user.click(await screen.findByRole('button', { name: 'More actions' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Reverse' }));
  const rev = await screen.findByRole('dialog');
  expect(within(rev).getByText(/two different people, the manager and the Super Admin/)).toBeVisible();
  expect(within(rev).getByRole('list', { name: 'Approvals needed' })).toBeVisible();
  expect(
    within(rev)
      .getAllByRole('button', { name: 'Reverse' })
      .find((x) => x.textContent === 'Reverse'),
  ).toBeDisabled();
});
