import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { myIds } from '@/mocks/people';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { MyTimePage } from './my-time';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = () =>
  renderApp(
    <SessionProvider
      session={{
        actor_id: '00000000-0000-4000-8000-000000000555',
        roles: ['CS'],
        permissions: [],
        expires_at: '',
      }}
    >
      <MyTimePage />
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

test('today’s shift has one button, and checking in sends the shift', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Check in' }));
  await waitFor(() =>
    expect(sent.some((s) => s.path.endsWith(`/shifts/${myIds.shift}/check-in`))).toBe(true),
  );
  expect(await screen.findByRole('status')).toHaveTextContent(/Checked in at/);
});

test('the time shown is the server’s, not the device’s', async () => {
  app();
  const line = await screen.findByText(/Server time/);
  // The server said 10:00 GMT, which is 12:00 in Cairo; the device's own clock is never what is printed.
  expect(line).toHaveTextContent(/12:0\d/);
  expect(line.textContent).not.toContain(String(new Date().getFullYear() + 5));
});

test('a returned attendance opens for correction with a reason', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Correct' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Correct' })
    .find((b) => b.textContent === 'Correct')!;
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/Reason/), 'I forgot to check out');
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/correct'))?.body).toMatchObject({
      reason: 'I forgot to check out',
    }),
  );
});

test('a leave request and its state are shown, and a pending one can be withdrawn', async () => {
  server.use(
    http.get('*/api/v1/leave-requests', () =>
      HttpResponse.json({
        items: [
          {
            id: myIds.leave,
            version: 1,
            staff: 's',
            starts: '2026-12-30T00:00:00Z',
            ends: '2026-12-31T00:00:00Z',
            category: 'annual',
            state: 'pending',
            created_at: '',
            updated_at: '',
          },
        ],
        next_cursor: null,
      }),
    ),
  );
  const user = userEvent.setup();
  app();
  expect(await screen.findByText('Waiting for a decision')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Withdraw' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/Reason/), 'Plans changed');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Withdraw' })
      .find((b) => b.textContent === 'Withdraw')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/withdraw'))?.body).toEqual({ reason: 'Plans changed' }),
  );
});

test('training to complete is finished with a date and proof', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Complete' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Complete' })
      .find((b) => b.textContent === 'Complete')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/complete'))?.body).toHaveProperty('completed'),
  );
});

test('asking for leave files it under the signed-in login', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Ask for leave' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/^From/), '2027-01-10T08:00');
  await user.type(within(dialog).getByLabelText(/^Until/), '2027-01-12T08:00');
  await user.type(within(dialog).getByLabelText(/^Kind/), 'annual');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Ask for leave' })
      .find((b) => b.textContent === 'Ask for leave')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/leave-requests'))?.body).toMatchObject({
      staff: '00000000-0000-4000-8000-000000000555',
      category: 'annual',
    }),
  );
});
