import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { adjustmentIds } from '@/mocks/billing';
import { renderApp } from '@/mocks/render';
import { resetApprovals, seedVotes } from '@/mocks/tasks';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { AdjustmentPage, AdjustmentsPage } from './adjustments';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const ME = '00000000-0000-4000-8000-000000000001';
const app = (ui: React.ReactElement, roles = ['Finance']) =>
  renderApp(
    <SessionProvider session={{ actor_id: ME, roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  resetApprovals();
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

test('the list names each adjustment by kind, amount and state', async () => {
  app(<AdjustmentsPage />, ['FinanceManager']);
  expect((await screen.findAllByText('Refund')).length).toBeGreaterThan(0);
  expect(screen.getAllByText('Waiting for approval').length).toBeGreaterThan(0);
});

test('Finance starts an adjustment against one payment or invoice, with where a refund goes', async () => {
  const user = userEvent.setup();
  app(<AdjustmentsPage />);
  await user.click(await screen.findByRole('button', { name: 'New adjustment' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'New adjustment' })
    .find((b) => b.textContent === 'New adjustment')!;
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/^Payment/), '00000000-0000-4000-8000-000000017004');
  await user.type(within(dialog).getByLabelText(/^Amount/), '250');
  await user.type(within(dialog).getByLabelText(/^Reason/), 'Service not done');
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/^Where the refund goes/), 'The same InstaPay account');
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/adjustments'))?.body).toMatchObject({
      kind: 'refund',
      payment: '00000000-0000-4000-8000-000000017004',
      amount: 25_000,
      destination: 'The same InstaPay account',
    }),
  );
});

test('the original record stays in view with the correction beside it', async () => {
  app(<AdjustmentPage id={adjustmentIds.requested} />, ['FinanceManager']);
  expect(await screen.findByRole('heading', { name: 'The original' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'The correction' })).toBeVisible();
  expect((await screen.findAllByText('Karim Adel')).length).toBeGreaterThan(0);
});

test('one person cannot take both seats: after voting there is no vote button, only the wait', async () => {
  seedVotes({
    target_type: 'adjustment',
    target: adjustmentIds.requested,
    revision: 1,
    action: 'refund',
    voter: ME,
    capacity: 'manager',
  });
  app(<AdjustmentPage id={adjustmentIds.requested} />, ['FinanceManager']);
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull());
  expect(await screen.findByRole('status')).toHaveTextContent(/Waiting for/);
});

test('a slow answer on apply never offers a second try; it says "Being checked"', async () => {
  server.use(
    http.post('*/api/v1/adjustments/:id/apply', () =>
      HttpResponse.json({ code: 'timeout', message: 'x' }, { status: 504 }),
    ),
  );
  const user = userEvent.setup();
  app(<AdjustmentPage id={adjustmentIds.approved} />);
  await user.click(await screen.findByRole('button', { name: 'Apply' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Apply' })
      .find((b) => b.textContent === 'Apply')!,
  );
  expect(await screen.findByText(/Being checked/)).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull());
  expect(sent.filter((s) => s.path.endsWith('/apply'))).toHaveLength(1);
});

test('applying an approved adjustment is Finance’s, with the proof', async () => {
  const user = userEvent.setup();
  const first = app(<AdjustmentPage id={adjustmentIds.approved} />, ['FinanceManager']);
  await screen.findByRole('heading', { name: 'The original' });
  expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
  first.unmount();
  app(<AdjustmentPage id={adjustmentIds.approved} />);
  await user.click(await screen.findByRole('button', { name: 'Apply' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/The money moves once, after both approvals/)).toBeVisible();
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Apply' })
      .find((b) => b.textContent === 'Apply')!,
  );
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/apply'))).toBe(true));
});
