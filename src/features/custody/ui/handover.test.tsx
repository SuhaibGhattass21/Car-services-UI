import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { custodyIds, handoverIds } from '@/mocks/custody';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { HandoverPage, NewHandover } from './handover';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['Ops']) =>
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

test('the form has a section for outside, inside, damage, belongings and keys with photos beside each', async () => {
  app(<NewHandover custody={custodyIds.held} />);
  for (const s of ['Outside', 'Inside', 'Damage', 'Belongings', 'Keys'])
    expect(await screen.findByLabelText(new RegExp(`^${s}`))).toBeVisible();
  expect(screen.getAllByLabelText(/^Photos: /)).toHaveLength(5);
  expect(screen.getByLabelText(/^Mileage/)).toBeVisible();
  expect(screen.getByLabelText(/^Fuel/)).toBeVisible();
});

test('sealing is refused without a fresh pin or an exception, before anything is sent', async () => {
  app(<HandoverPage id={handoverIds.draft} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Seal the packet' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText('Sealing needs a fresh pin or a documented exception.')).toBeVisible();
  const go = within(dialog)
    .getAllByRole('button', { name: 'Seal the packet' })
    .find((b) => b.textContent === 'Seal the packet')!;
  expect(go).toBeDisabled();
  await userEvent.type(
    within(dialog).getByLabelText(/Exception record id/),
    '00000000-0000-4000-8000-000000000999',
  );
  expect(go).toBeEnabled();
  await userEvent.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/submit'))?.body).toMatchObject({
      exception: '00000000-0000-4000-8000-000000000999',
    }),
  );
});

test('a stale pin refused by the server is explained in words', async () => {
  server.use(
    http.post('*/api/v1/handovers/:id/submit', () =>
      HttpResponse.json({ code: 'blocked', message: 'x', errors: ['pin_stale:Operations'] }, { status: 422 }),
    ),
  );
  app(<HandoverPage id={handoverIds.draft} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Seal the packet' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.type(
    within(dialog).getByLabelText(/Exception record id/),
    '00000000-0000-4000-8000-000000000999',
  );
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name: 'Seal the packet' })
      .find((b) => b.textContent === 'Seal the packet')!,
  );
  expect(await screen.findByText(/missing or not fresh/)).toBeVisible();
});

test('after sealing, the two signatures are seats; a signature of an older digest shows as no longer valid', async () => {
  const first = app(<HandoverPage id={handoverIds.sealed} />);
  expect(await screen.findByText('Signed')).toBeVisible();
  expect(screen.getByText('Waiting')).toBeVisible();
  expect(screen.getByLabelText('Seal')).toHaveTextContent('abcdef01');
  first.unmount();
  app(<HandoverPage id={handoverIds.changed} />);
  expect(await screen.findByText('No longer valid')).toBeVisible();
  expect(screen.getByText(/must be signed again/)).toBeVisible();
  expect(screen.getByText('Changed since sealing')).toBeVisible();
});

test('nobody can sign for someone else here: there is no sign control, and the page says where signing happens', async () => {
  app(<HandoverPage id={handoverIds.sealed} />);
  expect(await screen.findByText(/Nobody can sign for someone else here/)).toBeVisible();
  expect(screen.queryByRole('button', { name: /sign/i })).toBeNull();
});
