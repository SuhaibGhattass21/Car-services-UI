import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { resetTasks } from '@/mocks/tasks';
import { SessionProvider } from '@/shared/session';
import { TeamQueue } from './team-queue';

const as = (...roles: string[]) => ({ actor_id: 'a', roles, permissions: [], expires_at: '' });
const app = (roles: string[]) =>
  renderApp(
    <SessionProvider session={as(...roles)}>
      <TeamQueue />
    </SessionProvider>,
  );
beforeEach(resetTasks);

const sent: { path: string; body: unknown; key: string | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  server.events.on('request:start', async ({ request }) => {
    const path = new URL(request.url).pathname;
    if (request.method === 'POST' && path.includes('/tasks/'))
      sent.push({
        path,
        body: await request
          .clone()
          .json()
          .catch(() => null),
        key: request.headers.get('Idempotency-Key'),
      });
  });
});
afterEach(() => server.events.removeAllListeners());

const menu = async (name: RegExp, item: string) => {
  await userEvent.click(await screen.findByRole('button', { name }));
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
};

test('submitted work is listed before unclaimed work', async () => {
  app(['Manager']);
  const sections = await screen.findAllByRole('region');
  expect(sections.map((s) => s.getAttribute('aria-label'))).toEqual([
    'Waiting for your review',
    'Unclaimed, oldest first',
  ]);
  expect(await within(sections[0]!).findByText('Review request 5')).toBeVisible();
});

test('sending back needs a reason, and sends exactly it', async () => {
  app(['Manager']);
  await menu(/Actions for Review request 5/, 'Send back');
  const confirm = screen.getByRole('button', { name: 'Send back' });
  expect(confirm).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/Reason/), 'Photos are missing');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toEqual({ decision: 'return', reason: 'Photos are missing' });
});

test('approving twice creates one next step: a second press sends nothing more', async () => {
  app(['Manager']);
  await menu(/Actions for Review request 5/, 'Approve');
  const confirm = screen.getByRole('button', { name: 'Approve' });
  await userEvent.dblClick(confirm);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(sent).toHaveLength(1);
  expect(sent[0]!.body).toEqual({ decision: 'approve' });
  expect(sent[0]!.key).toBeTruthy();
});

test('reassigning needs a person and a reason', async () => {
  app(['Manager']);
  await menu(/Actions for Review request 3/, 'Reassign');
  expect(screen.getByRole('button', { name: 'Reassign' })).toBeDisabled();
  await userEvent.click(await screen.findByRole('combobox', { name: /New assignee/ }));
  await userEvent.click((await screen.findAllByRole('option'))[2]!);
  await userEvent.type(screen.getByLabelText(/Reason/), 'On leave');
  await userEvent.click(screen.getByRole('button', { name: 'Reassign' }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toMatchObject({ reason: 'On leave', staff: expect.any(String) });
});

test('Ops sees the parallel step; the dialog lists what still has to finish first', async () => {
  server.use(
    http.post('*/api/v1/tasks/:id/parallel', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['diagnosis_open:Technical', 'deposit_unverified:Finance'] },
        { status: 422 },
      ),
    ),
  );
  app(['Ops']);
  expect(screen.queryByRole('button', { name: /Actions for Review request 5/ })).toBeNull();
  await menu(/Actions for Review request 3/, 'Allow in parallel');
  await userEvent.selectOptions(await screen.findByLabelText(/Step to start now/), 'Review request 4');
  await userEvent.click(screen.getByRole('button', { name: 'Allow in parallel' }));
  expect(await screen.findByText('This cannot go ahead yet')).toBeVisible();
  const items = within(screen.getByRole('dialog')).getAllByRole('listitem');
  expect(items[0]).toHaveTextContent('Owned by the technical office');
  expect(items[1]).toHaveTextContent('Owned by Finance');
});

test('a Manager sees no parallel step and Ops sees no approve', async () => {
  const { unmount } = app(['Manager']);
  await userEvent.click(await screen.findByRole('button', { name: /Actions for Review request 3/ }));
  expect(screen.queryByRole('menuitem', { name: 'Allow in parallel' })).toBeNull();
  unmount();
  app(['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: /Actions for Review request 3/ }));
  expect(screen.queryByRole('menuitem', { name: 'Approve' })).toBeNull();
});

test('the history drawer shows only this task’s changes', async () => {
  app(['Manager']);
  await menu(/Actions for Review request 5/, 'History');
  const drawer = await screen.findByRole('dialog');
  expect(await within(drawer).findByText('Created → In queue')).toBeVisible();
  expect(within(drawer).getByText('In queue → Claimed')).toBeVisible();
  expect(within(drawer).getAllByRole('listitem')).toHaveLength(2);
});
