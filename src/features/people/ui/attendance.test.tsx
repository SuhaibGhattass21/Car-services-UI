import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { attendanceIds } from '@/mocks/people';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { AttendancePage } from './attendance';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (roles = ['Manager']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <AttendancePage />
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

test('planned sits beside actual, and the difference is in minutes without a judgement word', async () => {
  app();
  const table = await screen.findByRole('table', { name: 'Attendance' });
  await within(table).findAllByText(/min$/);
  expect(table).not.toHaveTextContent(/late|early|absent/i);
  expect(within(table).getByText('Planned')).toBeVisible();
  expect(within(table).getByText('Actual')).toBeVisible();
});

test('only complete records are selected together, and an open one is left out', async () => {
  const user = userEvent.setup();
  app();
  await screen.findByRole('table', { name: 'Attendance' });
  await user.click(await screen.findByRole('button', { name: 'Select all complete records' }));
  expect(screen.getByText('2 selected')).toBeVisible();
});

test('approving several sends one command each and names any that failed', async () => {
  server.use(
    http.post('*/api/v1/attendance/:id/review', ({ params }) =>
      params.id === attendanceIds.refused
        ? HttpResponse.json({ code: 'forbidden', message: 'x' }, { status: 403 })
        : HttpResponse.json({ id: params.id, version: 2, correlation: 'c' }),
    ),
  );
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Select all complete records' }));
  await user.click(screen.getByRole('button', { name: 'Approve the selected' }));
  await waitFor(() => expect(sent.filter((s) => s.path.endsWith('/review'))).toHaveLength(2));
  expect(sent.every((s) => (s.body as { decision: string }).decision === 'approve')).toBe(true);
  expect(new Set(sent.map((s) => s.path)).size).toBe(2);
  expect(await screen.findByRole('alert')).toHaveTextContent(/Not approved: .*Mona Hassan/);
  expect(screen.getByText(/Approved: Mona Hassan/)).toBeVisible();
});

test('returning needs a reason', async () => {
  const user = userEvent.setup();
  app();
  await user.click((await screen.findAllByRole('button', { name: 'Return' }))[0]!);
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Return' })
    .find((b) => b.textContent === 'Return')!;
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/Reason/), 'Times look wrong');
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/review'))?.body).toEqual({
      decision: 'return',
      reason: 'Times look wrong',
    }),
  );
});

test('HR reads the records but has no review buttons', async () => {
  app(['HR']);
  await screen.findByRole('table', { name: 'Attendance' });
  expect(screen.queryByRole('button', { name: 'Approve the selected' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Return' })).toBeNull();
});
