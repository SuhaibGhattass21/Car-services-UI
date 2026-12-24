import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { holdIds, jobIds } from '@/mocks/jobs';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { tabsFor } from '../../../app/(portal)/jobs/[id]/tabs';
import { JobOverview } from './job-overview';
import { JobShell } from './job-shell';
import { JobsPage } from './jobs-page';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const shell = (id: string, roles: string[]) =>
  app(
    <JobShell id={id} tabs={(r) => tabsFor(r, { includeUnbuilt: true })}>
      <JobOverview id={id} />
    </JobShell>,
    roles,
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

test('the queue lists jobs by reference and state', async () => {
  app(<JobsPage />, ['Ops']);
  expect(await screen.findByRole('link', { name: 'JOB-2026-000101' })).toHaveAttribute(
    'href',
    `/jobs/${jobIds.active}`,
  );
});

test('the job page shows the real stage and its tabs for the role', async () => {
  shell(jobIds.active, ['Finance']);
  const track = await screen.findByRole('list', { name: 'Job progress' });
  expect(within(track).getByText('In progress').closest('li')).toHaveAttribute('aria-current', 'step');
  const tabs = screen.getByRole('navigation', { name: 'Sections' });
  expect(
    within(tabs)
      .getAllByRole('link')
      .map((l) => l.textContent),
  ).toEqual(['Overview', 'Quotes', 'Money']);
});

test('a tow-in job shows the custody stops', async () => {
  shell(jobIds.tow, ['Ops']);
  const track = await screen.findByRole('list', { name: 'Job progress' });
  expect(within(track).getByText('In our custody')).toBeVisible();
});

test('a held job names its hold and its track stands still', async () => {
  shell(jobIds.held, ['Ops']);
  expect(await screen.findByText('Held by Finance')).toBeVisible();
  expect(screen.getAllByText('Next step: Verify the transfer').length).toBeGreaterThan(0);
  expect(screen.getByText('The track stands still while a hold is open.')).toBeVisible();
  const track = screen.getByRole('list', { name: 'Job progress' });
  expect(track).toHaveAttribute('data-moving', 'false');
});

test('clearing another department’s hold is not offered', async () => {
  shell(jobIds.held, ['Ops']);
  const finance = (await screen.findByText('Held by Finance')).closest('li')!;
  const ops = (await screen.findByText('Held by Ops')).closest('li')!;
  expect(within(finance).queryByRole('button', { name: 'Clear hold' })).toBeNull();
  expect(within(ops).getByRole('button', { name: 'Clear hold' })).toBeVisible();
});

test('the owner clears a hold by saying what was done', async () => {
  shell(jobIds.held, ['Finance']);
  await userEvent.click(await screen.findByRole('button', { name: 'Clear hold' }));
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', { name: 'Clear hold' });
  expect(confirm).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/What was done/), 'Transfer matched the bank statement');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.length).toBeGreaterThan(0));
  expect(sent.map((s) => s.path)).toEqual([`/api/v1/job-holds/${holdIds.finance}/clear`]);
  expect(sent.find((s) => s.path.endsWith('/clear'))!.body).toEqual({
    evidence: 'Transfer matched the bank statement',
  });
});

test('a cleared hold is not listed as open', async () => {
  shell(jobIds.held, ['Ops']);
  await screen.findByText('Held by Finance');
  expect(screen.queryByText('Old hold')).toBeNull();
});

test('a role outside the hold roles sees no place-a-hold button', async () => {
  shell(jobIds.active, ['CS']);
  await screen.findByRole('list', { name: 'Job progress' });
  expect(screen.queryByRole('button', { name: 'Place a hold' })).toBeNull();
});
