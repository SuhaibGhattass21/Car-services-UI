import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { CashPage } from './cash';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (roles = ['Finance']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <CashPage />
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

test('expected, counted and difference are shown per collector and day, the difference as the server gave it', async () => {
  app();
  const short = (await screen.findByText(/One note was torn/)).closest('li')!;
  expect(within(short).getByText('Expected')).toBeVisible();
  expect(within(short).getByText('Counted')).toBeVisible();
  expect(within(short).getByText('Difference')).toBeVisible();
  expect(within(short).getByText(/100/)).toBeVisible();
  const clean = screen.getAllByText('No difference')[0]!.closest('li')!;
  expect(clean).toBeVisible();
});

test('a difference must be explained before settling', async () => {
  const user = userEvent.setup();
  app();
  const short = (await screen.findByText(/One note was torn/)).closest('li')!;
  await user.click(within(short).getByRole('button', { name: 'Settle' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('There is a difference. Explain it before settling.')).toBeVisible();
  const go = within(dialog)
    .getAllByRole('button', { name: 'Settle' })
    .find((b) => b.textContent === 'Settle')!;
  expect(go).toBeDisabled();
  await user.type(
    within(dialog).getByLabelText(/Why the difference is accepted/),
    'Torn note replaced by the collector',
  );
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/settle'))?.body).toEqual({
      decision: 'settle',
      reason: 'Torn note replaced by the collector',
    }),
  );
});

test('a day with no difference settles without a reason', async () => {
  const user = userEvent.setup();
  app();
  const clean = (await screen.findAllByText('No difference'))[0]!.closest('li')!;
  await user.click(within(clean).getByRole('button', { name: 'Settle' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Settle' })
      .find((b) => b.textContent === 'Settle')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/settle'))?.body).toEqual({ decision: 'settle' }),
  );
});

test('disputing needs a reason', async () => {
  const user = userEvent.setup();
  app();
  const clean = (await screen.findAllByText('No difference'))[0]!.closest('li')!;
  await user.click(within(clean).getByRole('button', { name: 'Dispute' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Dispute' })
    .find((b) => b.textContent === 'Dispute')!;
  expect(go).toBeDisabled();
});
