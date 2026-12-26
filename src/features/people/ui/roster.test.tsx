import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { leaveStaff } from '@/mocks/people';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { RosterPage } from './roster';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (locale: 'en' | 'ar' = 'en') =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['HR'], permissions: [], expires_at: '' }}>
      <RosterPage />
    </SessionProvider>,
    { locale },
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
// The week starts on Saturday: on a Friday the night shift and the leave of tomorrow fall in the next one.
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T08:00:00Z') }));
afterEach(() => {
  vi.useRealTimers();
  server.events.removeAllListeners();
});

test('people are rows and a week of days is columns, with shifts drawn as bars', async () => {
  app();
  const grid = await screen.findByRole('group', { name: 'Week grid' });
  expect(await within(grid).findAllByText('Mona Hassan')).not.toHaveLength(0);
  expect((await within(grid).findAllByRole('button', { name: /Shift · 8 hours/ })).length).toBeGreaterThan(0);
});

test('a night shift is drawn across midnight and keeps its length', async () => {
  app();
  const grid = await screen.findByRole('group', { name: 'Week grid' });
  const night = await within(grid).findAllByRole('button', { name: /Night shift · 8 hours/ });
  expect(night.length).toBe(2);
});

test('approved leave is hatched and a shift planned over it is not allowed', async () => {
  const user = userEvent.setup();
  app();
  const grid = await screen.findByRole('group', { name: 'Week grid' });
  await waitFor(() => expect(within(grid).getAllByText(/On leave/).length).toBeGreaterThan(0));
  await user.click(screen.getByRole('button', { name: 'Plan a shift' }));
  const dialog = await screen.findByRole('dialog');
  await user.selectOptions(within(dialog).getByLabelText(/^Person/), leaveStaff);
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  await user.type(within(dialog).getByLabelText(/^From/), `${tomorrow}T09:00`);
  await user.type(within(dialog).getByLabelText(/^Until/), `${tomorrow}T17:00`);
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(/cannot be planned over it/);
  expect(
    within(dialog)
      .getAllByRole('button', { name: 'Plan a shift' })
      .find((b) => b.textContent === 'Plan a shift'),
  ).toBeDisabled();
});

test('a shift over approved leave is refused by the server too, in words', async () => {
  server.use(
    http.post('*/api/v1/shifts', () =>
      HttpResponse.json({ code: 'blocked', message: 'x', errors: ['on_leave:HR'] }, { status: 422 }),
    ),
  );
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Plan a shift' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/^From/), '2031-01-10T09:00');
  await user.type(within(dialog).getByLabelText(/^Until/), '2031-01-10T17:00');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Plan a shift' })
      .find((b) => b.textContent === 'Plan a shift')!,
  );
  expect(await screen.findByText(/is on approved leave then/)).toBeVisible();
});

test('cancelling a shift says its work goes back and needs a reason', async () => {
  const user = userEvent.setup();
  app();
  const grid = await screen.findByRole('group', { name: 'Week grid' });
  await user.click((await within(grid).findAllByRole('button', { name: /Shift · 8 hours/ }))[0]!);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/goes back to Operations to be assigned again/)).toBeVisible();
  const go = within(dialog)
    .getAllByRole('button', { name: 'Cancel the shift' })
    .find((b) => b.textContent === 'Cancel the shift')!;
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/Reason/), 'Sick');
  await user.click(go);
  await waitFor(() => expect(sent.find((s) => s.path.endsWith('/cancel'))?.body).toEqual({ reason: 'Sick' }));
});

test('the grid runs right to left in Arabic', async () => {
  app('ar');
  expect(await screen.findByRole('group', { name: 'جدول الأسبوع' })).toHaveAttribute('dir', 'rtl');
});
