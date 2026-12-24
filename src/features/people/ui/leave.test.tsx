import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { LeavePage } from './leave';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (roles = ['Manager']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <LeavePage />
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

test('each request sits beside the planned shifts it touches', async () => {
  app();
  const touching = (await screen.findByText(/Family visit/)).closest('li')!;
  await waitFor(() => expect(within(touching).getAllByRole('listitem').length).toBeGreaterThan(0));
  const clear = (await screen.findByText(/sick/)).closest('li')!;
  expect(await within(clear).findByText('It touches no planned shift.')).toBeVisible();
});

test('approving with planned work shows what must be reassigned', async () => {
  const user = userEvent.setup();
  app();
  const touching = (await screen.findByText(/Family visit/)).closest('li')!;
  await waitFor(() => expect(within(touching).getAllByRole('listitem').length).toBeGreaterThan(0));
  await user.click(within(touching).getByRole('button', { name: 'Approve' }));
  const dialog = await screen.findByRole('dialog');
  expect(
    within(dialog).getByText('These shifts must be reassigned once the leave is approved:'),
  ).toBeVisible();
  expect(within(dialog).getAllByRole('listitem').length).toBeGreaterThan(0);
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Approve' })
      .find((b) => b.textContent === 'Approve')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/decide'))?.body).toEqual({ decision: 'approve' }),
  );
});

test('rejecting needs a reason', async () => {
  const user = userEvent.setup();
  app();
  const clear = (await screen.findByText(/sick/)).closest('li')!;
  await user.click(within(clear).getByRole('button', { name: 'Reject' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Reject' })
    .find((b) => b.textContent === 'Reject')!;
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/Reason for rejecting/), 'Short staffed');
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/decide'))?.body).toEqual({
      decision: 'reject',
      reason: 'Short staffed',
    }),
  );
});

test('only the Manager decides', async () => {
  app(['HR']);
  await screen.findAllByRole('listitem');
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
});
