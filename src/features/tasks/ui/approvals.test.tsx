import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { exceptionApproved, resetTasks, seedVotes } from '@/mocks/tasks';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ApprovalsPage } from './approvals-page';
import { ExceptionsPage } from './exceptions-page';
import { VotePanel } from '@/shared/approvals/vote-panel';

vi.mock('next/navigation', () => import('@/mocks/navigation'));

const ME = '00000000-0000-4000-8000-000000000001';
const OTHER = '00000000-0000-4000-8000-0000000000b2';
const app = (ui: React.ReactElement, roles = ['Manager']) =>
  renderApp(
    <SessionProvider session={{ actor_id: ME, roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
beforeEach(resetTasks);
const on = {
  target_type: 'adjustment',
  target: '00000000-0000-4000-8000-000000007100',
  revision: 1,
  action: 'refund',
};

test('the list shows what waits for my seat: one approval already, from someone else', async () => {
  app(<ApprovalsPage />);
  expect(await screen.findByText('Give money back')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute(
    'href',
    `/finance/adjustments/${on.target}`,
  );
});

test('a decision I already voted on is not in my list', async () => {
  seedVotes({ voter: ME });
  app(<ApprovalsPage />);
  expect(await screen.findByText('Nothing is waiting for your seat.')).toBeVisible();
});

test('the person who voted sees the other seat as waiting and has no button', async () => {
  seedVotes({ voter: ME, capacity: 'manager' });
  app(<VotePanel on={on} />);
  expect(await screen.findByText('Waiting for the Super Admin')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
});

test('a different person can take the empty seat, and rejecting needs a reason', async () => {
  app(<VotePanel on={on} />, ['SA']);
  await userEvent.click(await screen.findByRole('button', { name: 'Reject' }));
  expect(screen.getByRole('button', { name: 'Reject', hidden: false })).toBeDefined();
  const dialog = screen.getByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: 'Reject' });
  expect(confirm).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Amount is wrong');
  expect(confirm).toBeEnabled();
});

test('a new revision empties both seats and offers the vote again', async () => {
  seedVotes({ voter: ME, capacity: 'manager' }, { voter: OTHER, capacity: 'super' });
  const { unmount } = app(<VotePanel on={on} />);
  expect(await screen.findAllByText('Approved')).toHaveLength(2);
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  unmount();
  app(<VotePanel on={{ ...on, revision: 2 }} />);
  expect(await screen.findAllByText('Waiting')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Approve' })).toBeVisible();
});

test('a role that may vote but not read sees buttons and an explanation, not the seats', async () => {
  server.use(
    http.get('*/api/v1/approvals', () =>
      HttpResponse.json({ code: 'forbidden', message: 'x' }, { status: 403 }),
    ),
  );
  app(<VotePanel on={on} />, ['Finance']);
  expect(await screen.findByText(/cannot see the other votes/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Approve' })).toBeVisible();
  expect(screen.queryByRole('list', { name: 'Approvals needed' })).toBeNull();
});

test('apply is offered once: after it is applied the button is gone', async () => {
  seedVotes(
    {
      target_type: 'exception_record',
      target: exceptionApproved,
      action: 'missing_photo',
      voter: OTHER,
      capacity: 'manager',
    },
    {
      target_type: 'exception_record',
      target: exceptionApproved,
      action: 'missing_photo',
      voter: '00000000-0000-4000-8000-0000000000c3',
      capacity: 'super',
    },
  );
  const applied: string[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.url.endsWith('/apply')) applied.push(request.url);
  });
  app(<ExceptionsPage />);
  const apply = await screen.findByRole('button', { name: 'Apply' });
  await userEvent.click(apply);
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Apply' }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull());
  expect(applied).toHaveLength(1);
  server.events.removeAllListeners();
});

test('an exception cannot be applied until both seats approved', async () => {
  app(<ExceptionsPage />);
  await screen.findByText('Missing photo');
  expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
});
