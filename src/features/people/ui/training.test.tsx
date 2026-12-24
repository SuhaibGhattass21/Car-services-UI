import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { EvaluationsPage, TrainingPage } from './training';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['HR']) =>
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

test('an expired certificate stays in the history, marked expired and listed first', async () => {
  app(<TrainingPage />);
  const firstAid = (await screen.findByText(/First aid/)).closest('li')!;
  expect(within(firstAid).getByText('Expired')).toBeVisible();
  expect(within(firstAid).getByText('Expired. It stays in the history.')).toBeVisible();
  const items = screen.getAllByRole('listitem');
  expect(items[0]).toBe(firstAid);
});

test('training can be grouped by person or by skill', async () => {
  const user = userEvent.setup();
  app(<TrainingPage />);
  expect(await screen.findAllByRole('heading', { level: 2, name: 'Mona Hassan' })).not.toHaveLength(0);
  await user.selectOptions(screen.getByLabelText(/^Group by/), 'skill');
  expect(await screen.findByRole('heading', { level: 2, name: 'Brake systems' })).toBeVisible();
});

test('verification without proof is not offered and is explained', async () => {
  app(<TrainingPage />);
  const noProof = (await screen.findByText(/Dispatch basics/)).closest('li')!;
  expect(within(noProof).getByText('Attach the proof before verifying.')).toBeVisible();
  expect(within(noProof).getByRole('button', { name: 'Verify' })).toBeDisabled();
});

test('verifying a record with proof sends the one command', async () => {
  const user = userEvent.setup();
  app(<TrainingPage />);
  const ready = (await screen.findByText(/Brake systems/)).closest('li')!;
  await user.click(within(ready).getByRole('button', { name: 'Verify' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Verify' })
      .find((b) => b.textContent === 'Verify')!,
  );
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/verify'))).toBe(true));
});

test('an evaluation shows the measured count apart from the manager’s words, provisional while the period is open', async () => {
  app(<EvaluationsPage />, ['Manager']);
  const closed = (await screen.findByText('Careful and fast.')).closest('li')!;
  expect(within(closed).getByText('Measured tasks:')).toBeVisible();
  expect(within(closed).getByText('Final')).toBeVisible();
  expect(within(closed).getByText('Manager’s words')).toBeVisible();
  const open = (await screen.findByText('Good start.')).closest('li')!;
  expect(within(open).getByText('Provisional: the period is still open')).toBeVisible();
});
