import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { handoverIds } from '@/mocks/custody';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { HandoverPage } from './handover';
import { VerifyInbox } from './verification';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Ops'], permissions: [], expires_at: '' }}>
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

test('the inbox lists sealed packets that wait for a decision', async () => {
  app(<VerifyInbox />);
  expect((await screen.findAllByRole('link')).length).toBeGreaterThan(0);
  expect(screen.queryByText('No packet is waiting.')).toBeNull();
});

test('the previous and the new condition sit side by side, section by section, with the changes marked', async () => {
  app(<HandoverPage id={handoverIds.unsigned} />);
  const table = await screen.findByRole('table', { name: 'Before and after' });
  const outside = within(table).getByRole('row', { name: /Outside/ });
  expect(await within(table).findByText('Clean')).toBeVisible();
  expect(within(outside).getByText('Scratch on door')).toBeVisible();
  expect(within(outside).getByText('Changed')).toBeVisible();
  expect(within(within(table).getByRole('row', { name: /Mileage/ })).getByText('Same')).toBeVisible();
});

test('two photos of the same side share one divider that the arrow keys move', async () => {
  app(<HandoverPage id={handoverIds.unsigned} />);
  const slider = await screen.findByRole('slider', { name: 'Move the divider between the two photos' });
  expect(slider).toHaveValue('50');
  slider.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(Number((slider as HTMLInputElement).value)).toBeGreaterThan(50);
});

test('for a return the release check lists the unpaid linked job that blocks it', async () => {
  app(<HandoverPage id={handoverIds.ret} />);
  const section = (await screen.findByRole('heading', { name: 'Release check' })).closest('section')!;
  expect(await within(section).findByText('The car cannot be released yet')).toBeVisible();
  expect(within(section).getByText(/A linked job is not settled · Finance/)).toBeVisible();
  expect(within(section).getByText(/A preview/)).toBeVisible();
});

test('a clean preview followed by a refusal keeps the car with us and lists the new blocker', async () => {
  server.use(
    http.post('*/api/v1/handovers/:id/verify', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['job_unsettled:Finance', 'pin_stale:Operations'] },
        { status: 422 },
      ),
    ),
  );
  app(<HandoverPage id={handoverIds.ret} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  await confirm('Approve');
  const alert = await screen.findByRole('alert');
  expect(within(alert).getAllByRole('listitem')).toHaveLength(2);
  expect(within(alert).getByText(/A linked job is not settled/)).toBeVisible();
  expect(screen.getByText('The car stays with us until this is verified.')).toBeVisible();
  expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
});

test('a missing signature leads to the two-seat exception, and approval waits for it', async () => {
  app(<HandoverPage id={handoverIds.unsigned} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  const dialog = await screen.findByRole('dialog');
  expect(
    within(dialog).getByText(/needs an exception approved by a manager and the Super Admin/),
  ).toBeVisible();
  expect(within(dialog).getByRole('list', { name: 'Approvals needed' })).toBeVisible();
  const go = within(dialog)
    .getAllByRole('button', { name: 'Approve' })
    .find((b) => b.textContent === 'Approve')!;
  expect(go).toBeDisabled();
  await userEvent.type(
    within(dialog).getByLabelText(/Exception record id/),
    '00000000-0000-4000-8000-000000000777',
  );
  await userEvent.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/verify'))?.body).toEqual({
      decision: 'approve',
      exception: '00000000-0000-4000-8000-000000000777',
    }),
  );
});

test('returning a packet needs a reason', async () => {
  app(<HandoverPage id={handoverIds.sealed} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Return the packet' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Return the packet' })
    .find((b) => b.textContent === 'Return the packet')!;
  expect(go).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Photos blurred');
  await userEvent.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/verify'))?.body).toEqual({
      decision: 'return',
      reason: 'Photos blurred',
    }),
  );
});
