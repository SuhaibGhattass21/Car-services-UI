import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { jobIds } from '@/mocks/jobs';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { TowDecision } from './tow-decision';

const app = (roles = ['Ops']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <TowDecision jobId={jobIds.active} />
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

test('with no report id the page says the report is not available to Operations yet', async () => {
  app();
  expect(await screen.findByText('Report not available to Operations yet')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Decide on the tow' })).toBeNull();
});

test('a typed report id opens the decision, which needs a reason', async () => {
  app();
  await userEvent.type(
    await screen.findByLabelText(/Field report id/),
    '00000000-0000-4000-8000-000000030001',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Use this report' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Decide on the tow' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/only approves the recommendation/)).toBeVisible();
  const confirm = within(dialog).getAllByRole('button', { name: 'Approve the tow' }).at(-1)!;
  expect(confirm).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Engine cannot be repaired on site');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/tow-decision'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/tow-decision'))!.body).toEqual({
    decision: 'approve',
    reason: 'Engine cannot be repaired on site',
  });
});

test('the tow and the repair are two separate lines, and deciding the tow leaves the repair line as it was', async () => {
  app();
  const lines = (await screen.findByRole('heading', { name: 'What the customer agreed to' })).closest(
    'section',
  )!;
  const repair = () => within(lines).getByText('Repair approved by customer').closest('div')!.textContent;
  const before = repair();
  expect(within(lines).getByText('Tow approved by customer')).toBeVisible();
  expect(before).toContain('Agreeing to the tow is not agreeing to a repair');
  await userEvent.type(screen.getByLabelText(/Field report id/), 'r1');
  await userEvent.click(screen.getByRole('button', { name: 'Use this report' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Decide on the tow' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'ok');
  await userEvent.click(within(dialog).getAllByRole('button', { name: 'Approve the tow' }).at(-1)!);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/tow-decision'))).toBe(true));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(repair()).toBe(before);
  expect(within(lines).getByText('Not yet')).toBeVisible();
});

test('the transport charge is a separate offer that Finance reviews and Operations publishes', async () => {
  app(['Finance']);
  expect(await screen.findByText('Waiting for Finance to review')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Approve' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Publish to the customer' })).toBeNull();
});

test('only Operations proposes the transport charge', async () => {
  app(['Finance']);
  await screen.findByText('Waiting for Finance to review');
  expect(screen.queryByRole('button', { name: 'Propose the transport charge' })).toBeNull();
});
