import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { otherPerson, resetTasks, task } from '@/mocks/tasks';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ClaimButton } from './claim-button';
import { MyWork } from './my-work';
import { TaskBar } from './task-bar';
import { TaskPage } from './task-page';

const session = {
  actor_id: '00000000-0000-4000-8000-000000000001',
  roles: ['Employee'],
  permissions: [],
  expires_at: '',
};
const app = (ui: React.ReactElement, locale: 'en' | 'ar' = 'en') =>
  renderApp(<SessionProvider session={session}>{ui}</SessionProvider>, { locale });

beforeEach(resetTasks);

test('three queues, returned first, and the returned one shows why', async () => {
  app(<MyWork />);
  const sections = await screen.findAllByRole('region');
  expect(sections.map((s) => s.getAttribute('aria-label'))).toEqual(['Returned to me', 'Mine', 'Available']);
  expect(await within(sections[0]!).findByText('Review request 1')).toBeVisible();
  expect(within(sections[0]!).getByText(/Why it came back/)).toBeVisible();
  expect(await within(sections[1]!).findByText('Review request 2')).toBeVisible();
  expect(await within(sections[2]!).findAllByRole('button', { name: 'Claim' })).toHaveLength(2);
});

test('claiming moves the task from Available to Mine', async () => {
  app(<MyWork />);
  const available = within((await screen.findAllByRole('region'))[2]!);
  await userEvent.click((await available.findAllByRole('button', { name: 'Claim' }))[0]!);
  expect(await within(screen.getAllByRole('region')[1]!).findByText('Review request 3')).toBeVisible();
});

test('two claims at once give one winner and one clear message', async () => {
  const t = task(9);
  app(
    <>
      <ClaimButton task={t} />
      <ClaimButton task={t} />
    </>,
  );
  server.use(
    http.get('*/api/v1/staff', () => HttpResponse.json({ code: 'forbidden', message: 'x' }, { status: 403 })),
  );
  // The mock holds no task 9, so answer the claim ourselves: first call wins, second loses.
  let calls = 0;
  server.use(
    http.post('*/api/v1/tasks/:id/claim', () =>
      ++calls === 1
        ? HttpResponse.json({ id: t.id, version: 2, correlation: 'c' })
        : HttpResponse.json({ code: 'already_claimed', message: 'x' }, { status: 409 }),
    ),
  );
  const [first, second] = screen.getAllByRole('button', { name: 'Claim' });
  await Promise.all([userEvent.click(first!), userEvent.click(second!)]);
  expect(await screen.findByRole('alert')).toHaveTextContent('Someone else claimed this first.');
  expect(screen.getAllByRole('alert')).toHaveLength(1);
});

test('the loser is told who has it now when the task shows an owner', async () => {
  const t = task(9, { owner: otherPerson });
  server.use(
    http.post('*/api/v1/tasks/:id/claim', () =>
      HttpResponse.json({ code: 'x', message: 'x' }, { status: 409 }),
    ),
  );
  app(<ClaimButton task={t} />);
  await userEvent.click(screen.getByRole('button', { name: 'Claim' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    `${otherPerson.slice(0, 8)} has it now. The list is up to date.`,
  );
});

test('a task of an unknown kind opens the plain task page without a record link', async () => {
  const t = task(3, { target_type: 'something_new' });
  server.use(http.get('*/api/v1/tasks/:id', () => HttpResponse.json(t)));
  app(<TaskPage id={t.id} />);
  expect(await screen.findByText(/no page of its own yet/)).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Open the record' })).toBeNull();
});

test('a known kind links to its record', async () => {
  const t = task(2, { state: 'claimed' });
  server.use(http.get('*/api/v1/tasks/:id', () => HttpResponse.json(t)));
  app(<TaskPage id={t.id} />);
  expect(await screen.findByRole('link', { name: 'Open the record' })).toHaveAttribute(
    'href',
    `/requests/${t.target}`,
  );
});

test('a record page takes the finished work only while the task is mine', async () => {
  const mine = task(2, { state: 'claimed', owner: session.actor_id });
  const sent: unknown[] = [];
  server.use(
    http.post('*/api/v1/tasks/:id/submit', async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ id: mine.id, version: 3, correlation: 'c' });
    }),
  );
  const { unmount } = app(<TaskBar path={`/requests/${mine.target}/fees`} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Hand in the work' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/head of your department checks it/)).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Hand in the work' }));
  await vi.waitFor(() => expect(sent).toEqual([{ result_id: mine.target }]));
  unmount();
  app(<TaskBar path="/requests/some-other-record" />);
  await new Promise((r) => setTimeout(r, 50));
  expect(screen.queryByRole('button', { name: 'Hand in the work' })).toBeNull();
});

test('work that came back can be taken up again by its owner', async () => {
  const back = task(1, { state: 'returned', owner: session.actor_id });
  const claimed: string[] = [];
  server.use(
    http.get('*/api/v1/tasks/:id', () => HttpResponse.json(back)),
    http.post('*/api/v1/tasks/:id/claim', ({ params }) => {
      claimed.push(String(params.id));
      return HttpResponse.json({ id: back.id, version: 3, correlation: 'c' });
    }),
  );
  app(<TaskPage id={back.id} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Work on it again' }));
  await vi.waitFor(() => expect(claimed).toEqual([back.id]));
});

test('the Arabic page reads in Arabic', async () => {
  app(<MyWork />, 'ar');
  expect(await screen.findByRole('heading', { level: 2, name: 'أُعيد إليّ' })).toBeVisible();
});
