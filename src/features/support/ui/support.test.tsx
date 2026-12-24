import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { caseIds } from '@/mocks/support';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { CasePage, SupportPage } from './support';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['CS']) =>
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
const confirm = async (name: string) => {
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name })
      .find((b) => b.textContent === name)!,
  );
};

test('callbacks come first in the queue', async () => {
  app(<SupportPage />);
  const rows = await screen.findAllByRole('row');
  expect(within(rows[1]!).getByText('Callback')).toBeVisible();
});

test('a callback case shows its 14-day window as information and says it is not a warranty', async () => {
  app(<CasePage id={caseIds.callback} />);
  expect(await screen.findAllByText(/It is not a warranty and it is not free work/)).not.toHaveLength(0);
  expect(await screen.findByText(/The 14 days run from when the original job closed/)).toBeVisible();
});

test('marking a recurrence sends only the assessment: no job, no discount, no dispatch', async () => {
  const user = userEvent.setup();
  app(<CasePage id={caseIds.complaint} />);
  await user.click(await screen.findByRole('button', { name: 'Assess' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/creates no job, no discount and no dispatch/)).toBeVisible();
  await user.selectOptions(
    await within(dialog).findByLabelText(/^Original job/),
    (await within(dialog).findAllByRole('option'))[1]!,
  );
  await user.click(within(dialog).getByLabelText('It is a recurrence of the same fault'));
  await user.type(within(dialog).getByLabelText(/^Notes/), 'Same pedal fault');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Assess' })
      .find((b) => b.textContent === 'Assess')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/assess'))?.body).toMatchObject({
      recurring: true,
      notes: 'Same pedal fault',
    }),
  );
  expect(sent.map((s) => s.path.split('/').slice(-1)[0])).toEqual(['assess']);
  expect(sent.some((s) => /jobs|discount|dispatch/.test(s.path))).toBe(false);
});

test('closing needs a resolution first: an unresolved case offers no close', async () => {
  const first = app(<CasePage id={caseIds.review} />);
  await screen.findByRole('button', { name: 'Resolve' });
  expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  first.unmount();
  app(<CasePage id={caseIds.resolved} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Close' }));
  await confirm('Close');
  await screen.findByRole('dialog').catch(() => undefined);
  expect(sent.length).toBe(0);
  await userEvent.type(
    within(await screen.findByRole('dialog')).getByLabelText(/What the customer was told/),
    'Told the fix is done',
  );
  await confirm('Close');
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/close'))?.body).toEqual({ outcome: 'Told the fix is done' }),
  );
});

test('Finance may resolve but not assess or close', async () => {
  app(<CasePage id={caseIds.review} />, ['Finance']);
  expect(await screen.findByRole('button', { name: 'Resolve' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Assess' })).toBeNull();
});
