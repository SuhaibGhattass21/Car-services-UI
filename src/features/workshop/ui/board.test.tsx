import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { WorkshopBoard } from './board';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (locale: 'en' | 'ar' = 'en') =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Workshop'], permissions: [], expires_at: '' }}>
      <WorkshopBoard />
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
  server.use(
    http.get('*/api/v1/work-orders', () =>
      HttpResponse.json({
        items: [
          {
            id: '00000000-0000-4000-8000-000000023002',
            ref: 'WO-0002',
            scope: 'Brake job',
            state: 'authorized',
          },
        ],
        next_cursor: null,
      }),
    ),
  );
});
afterEach(() => server.events.removeAllListeners());

test('resources are rows and a booking is a bar with its order', async () => {
  app();
  const grid = await screen.findByRole('group', { name: 'Day grid' });
  expect(await within(grid).findByText('Bay 1')).toBeVisible();
  expect(within(grid).getByText('Samir')).toBeVisible();
  expect(await within(grid).findByRole('button', { name: /WO-0002 · Booked/ })).toBeVisible();
});

test('a slot is booked from the form: order, resource and time', async () => {
  app();
  await userEvent.click(await screen.findByRole('button', { name: 'Book a slot' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.type(within(dialog).getByLabelText(/^From/), '2026-12-22T10:00');
  await userEvent.type(within(dialog).getByLabelText(/^Until/), '2026-12-22T12:00');
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name: 'Book a slot' })
      .find((b) => b.textContent === 'Book a slot')!,
  );
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/reservations'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/reservations'))!.body).toMatchObject({
    work: '00000000-0000-4000-8000-000000023002',
    resource: '00000000-0000-4000-8000-000000029001',
    priority: 1,
  });
});

test('everything a drag can do the form can do: choosing a free slot opens the form with that resource and hour', async () => {
  app();
  await userEvent.click(await screen.findByRole('button', { name: 'Samir, 14:00' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByLabelText(/^Resource/)).toHaveValue('00000000-0000-4000-8000-000000029002');
  expect(within(dialog).getByLabelText(/^From/)).not.toHaveValue('');
});

test('a conflict names the other order', async () => {
  server.use(
    http.post('*/api/v1/reservations', () =>
      HttpResponse.json({ code: 'blocked', message: 'x', errors: ['slot_taken:WO-0003'] }, { status: 422 }),
    ),
  );
  app();
  await userEvent.click(await screen.findByRole('button', { name: 'Bay 1, 10:00' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name: 'Book a slot' })
      .find((b) => b.textContent === 'Book a slot')!,
  );
  expect(await screen.findByText('This resource is already booked for WO-0003 at that time.')).toBeVisible();
});

test('a booking is released early or cancelled with a reason', async () => {
  app();
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel the booking' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Cancel the booking' })
    .find((b) => b.textContent === 'Cancel the booking')!;
  expect(go).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Car left');
  await userEvent.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/cancel'))?.body).toEqual({ reason: 'Car left' }),
  );
});

test('the grid runs right to left in Arabic', async () => {
  app('ar');
  const grid = await screen.findByRole('group', { name: 'جدول اليوم' });
  expect(grid).toHaveAttribute('dir', 'rtl');
  app('en');
});

test('the current hour is a line with the time written on it', async () => {
  app();
  await screen.findByRole('group', { name: 'Day grid' });
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(
      now,
    ),
  );
  if (hour >= 8 && hour <= 20) expect(await screen.findByText(/^Now \d\d:\d\d$/)).toBeVisible();
});
