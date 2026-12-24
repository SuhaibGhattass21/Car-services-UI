import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { Discount, Revisions } from './revisions';

const app = (ui: React.ReactElement, roles = ['Ops']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null; match: string | null }[] = [];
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
        match: request.headers.get('If-Match'),
      });
  });
});
afterEach(() => server.events.removeAllListeners());
const job = '00000000-0000-4000-8000-000000020001';
const draftJob = '00000000-0000-4000-8000-000000020002';

test('revisions are newest first with a tick each, and a replaced one is grey and says so', async () => {
  app(<Revisions job={job} />);
  const items = await screen.findAllByRole('listitem');
  const rows = items.filter((li) => li.textContent?.includes('Revision'));
  expect(rows.map((r) => r.textContent!.match(/Revision (\d)/)![1])).toEqual(['3', '2', '1']);
  expect(within(rows[2]!).getByText('Replaced')).toBeVisible();
  expect(within(rows[1]!).getByText('Replaced')).toBeVisible();
  expect(within(rows[0]!).queryByText('Replaced')).toBeNull();
  expect(within(rows[0]!).getByText('Waiting for the customer in the app')).toBeVisible();
});

test('there is no accept button and no code field anywhere', async () => {
  app(<Revisions job={job} />, ['Ops']);
  await screen.findAllByRole('listitem');
  expect(screen.getByText(/nothing to accept or enter here/)).toBeVisible();
  expect(screen.queryByRole('button', { name: /accept/i })).toBeNull();
  expect(screen.queryByLabelText(/code|otp/i)).toBeNull();
});

test('two revisions can be compared and the differences listed', async () => {
  app(<Revisions job={job} />);
  await screen.findAllByRole('listitem');
  await userEvent.selectOptions(screen.getByLabelText(/^Earlier/), 'Revision 1');
  await userEvent.selectOptions(screen.getByLabelText(/^Later/), 'Revision 3');
  const status = await screen.findByRole('status');
  expect(within(status).getByText(/state/)).toBeVisible();
  expect(within(status).getByText(/expires/)).toBeVisible();
});

test('Operations publishes an approved revision; the dialog states revision, expiry and version', async () => {
  app(<Revisions job={job} />, ['Ops']);
  await userEvent.click((await screen.findAllByRole('button', { name: /Actions for Q-2026-012/ }))[0]!);
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Publish to the customer' }));
  const dialog = await screen.findByRole('dialog');
  expect(await within(dialog).findByText('7')).toBeVisible();
  expect(within(dialog).getByText(/not shown to Operations/)).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Publish to the customer' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/publish'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/publish'))!.match).toBe('"7"');
});

test('publishing an outdated revision ends in a fresh review, not a retry', async () => {
  server.use(
    http.post('*/api/v1/quotations/:id/publish', () =>
      HttpResponse.json({ code: 'stale', message: 'x', current_version: 9 }, { status: 412 }),
    ),
  );
  app(<Revisions job={job} />, ['Ops']);
  await userEvent.click((await screen.findAllByRole('button', { name: /Actions for Q-2026-012/ }))[0]!);
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Publish to the customer' }));
  const dialog = await screen.findByRole('dialog');
  await within(dialog).findByText('7');
  const confirm = within(dialog).getByRole('button', { name: 'Publish to the customer' });
  await userEvent.click(confirm);
  expect(await screen.findByText('This record changed while you were reviewing it')).toBeVisible();
  expect(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Publish to the customer' }),
  ).toBeDisabled();
  expect(sent.filter((s) => s.path.endsWith('/publish'))).toHaveLength(1);
});

test('invalidating needs a reason', async () => {
  app(<Revisions job={job} />, ['Ops']);
  await userEvent.click((await screen.findAllByRole('button', { name: /Actions for Q-2026-013/ }))[0]!);
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Invalidate' }));
  const dialog = await screen.findByRole('dialog');
  await within(dialog).findByText('7');
  expect(within(dialog).getByRole('button', { name: 'Invalidate' })).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Part price changed');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Invalidate' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/invalidate'))).toBe(true));
});

test('Technical submits a draft; Finance reviews with a reason when returning', async () => {
  const first = app(<Revisions job={draftJob} />, ['Technical']);
  await userEvent.click(await screen.findByRole('button', { name: /Actions for/ }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Submit for review' }));
  await within(await screen.findByRole('dialog')).findByText('7');
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Submit for review' }),
  );
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/submit'))).toBe(true));
  first.unmount();
  app(<Revisions job="00000000-0000-4000-8000-000000020003" />, ['Finance']);
  await userEvent.click(await screen.findByRole('button', { name: /Actions for/ }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Review' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.selectOptions(await within(dialog).findByLabelText(/^Decision/), 'return');
  expect(within(dialog).getByRole('button', { name: 'Return' })).toBeDisabled();
});

test('a discount needs Super Admin, the amount and a reason', async () => {
  app(<Discount id="00000000-0000-4000-8000-000000027002" />, ['SA']);
  await userEvent.click(await screen.findByRole('button', { name: 'Discount' }));
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: 'Discount' });
  expect(confirm).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Discount amount/), '150');
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Goodwill');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/discount'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/discount'))!.body).toEqual({ amount: 15000, reason: 'Goodwill' });
});

