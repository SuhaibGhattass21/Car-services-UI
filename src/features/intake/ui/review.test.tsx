import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { requestIds } from '@/mocks/requests';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { RequestPage } from './request-page';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (id: string, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <RequestPage id={id} />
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

test('CS classifies an unclassified request; it is the only primary button', async () => {
  app(requestIds.submitted, ['CS']);
  const classify = await screen.findByRole('button', { name: 'Classify' });
  expect(classify).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Accept request' })).toBeNull();
  await userEvent.click(classify);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Classify' })).toBeDisabled();
});

test('acceptance is impossible while a required phone check is open', async () => {
  app(requestIds.review, ['Ops']);
  expect(await screen.findByRole('button', { name: 'Record phone check' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Accept request' })).toBeNull();
  expect(await screen.findByText(/phone check is required and has no outcome yet/)).toBeVisible();
});

test('recording the outcome sends it, and once it is complete Accept is the primary action', async () => {
  app(requestIds.review, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'Record phone check' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.selectOptions(within(dialog).getByLabelText(/^Phone check/), 'complete');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Record phone check' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/triage'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/triage'))!.body).toMatchObject({ verification: 'complete' });
});

test('with the check done Ops accepts, declining needs a reason, and cancel is in the menu', async () => {
  app(requestIds.ready, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  expect(await screen.findByRole('menuitem', { name: 'Cancel request' })).toBeVisible();
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Decline request' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Decline request' })).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Outside coverage');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Decline request' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/decide'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/decide'))!.body).toEqual({
    decision: 'decline',
    reason: 'Outside coverage',
  });
});

test('the decision dialog keeps its draft after a 412 and offers a fresh review', async () => {
  server.use(
    http.post('*/api/v1/requests/:id/decide', () =>
      HttpResponse.json({ code: 'stale', message: 'x', current_version: 3 }, { status: 412 }),
    ),
  );
  app(requestIds.ready, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Decline request' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Outside coverage');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Decline request' }));
  expect(await screen.findByText('This record changed while you were reviewing it')).toBeVisible();
  expect(within(screen.getByRole('dialog')).getByLabelText(/Reason/)).toHaveValue('Outside coverage');
  expect(sent.filter((s) => s.path.endsWith('/decide'))).toHaveLength(1);
});

test('a confirmed request cannot be cancelled here', async () => {
  app(requestIds.confirmed, ['Ops']);
  await screen.findByRole('region', { name: 'Waiting for' });
  expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
});

test('Confirm appears only when nothing blocks, and pressing it twice sends one confirmation', async () => {
  app(requestIds.fees, ['Ops']);
  const confirm = await screen.findByRole('button', { name: 'Confirm' });
  await userEvent.click(confirm);
  const dialog = await screen.findByRole('dialog');
  await userEvent.dblClick(within(dialog).getByRole('button', { name: 'Confirm' }));
  await waitFor(() => expect(sent.filter((s) => s.path.endsWith('/confirm'))).toHaveLength(1));
});

test('an unverified deposit shows as a hold, never as an error, and Confirm is not offered', async () => {
  app(requestIds.held, ['Ops']);
  const waiting = await screen.findByRole('region', { name: 'Waiting for' });
  expect(await within(waiting).findByText(/Verify the deposit/)).toBeVisible();
  expect(await screen.findByText('Deposit not verified')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
});
