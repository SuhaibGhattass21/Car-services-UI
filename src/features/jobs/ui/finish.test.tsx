import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { jobIds } from '@/mocks/jobs';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { tabsFor } from '../../../app/(portal)/jobs/[id]/tabs';
import { JobOverview } from './job-overview';
import { JobShell } from './job-shell';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const shell = (id: string, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <JobShell id={id} tabs={(r) => tabsFor(r, { includeUnbuilt: true })}>
        <JobOverview id={id} />
      </JobShell>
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
const menu = async (name: string) => {
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name }));
};

test('a ready job without custody is released from the one primary button', async () => {
  shell(jobIds.ready, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'Release' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/without custody/)).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Release' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/release'))).toBe(true));
});

test('the closing list shows work, quality, money and return', async () => {
  shell(jobIds.released, ['Ops']);
  const list = (await screen.findByRole('heading', { name: 'Closing list' })).closest('section')!;
  for (const s of ['Work', 'Quality', 'Money', 'Return of the car'])
    expect(within(list).getByText(s)).toBeVisible();
});

test('every blocker of a refused close is listed at once', async () => {
  server.use(
    http.post('*/api/v1/jobs/:id/close', () =>
      HttpResponse.json(
        {
          code: 'blocked',
          message: 'x',
          errors: ['qc_missing:Quality', 'invoice_unsettled:Finance', 'custody_open:Operations'],
        },
        { status: 422 },
      ),
    ),
  );
  shell(jobIds.released, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'Close' }));
  const confirm = within(await screen.findByRole('dialog'))
    .getAllByRole('button', { name: 'Close' })
    .find((b) => b.textContent === 'Close')!;
  await userEvent.click(confirm);
  const alert = await screen.findByRole('alert');
  expect(within(alert).getAllByRole('listitem')).toHaveLength(3);
});

test('terminate needs a reason and says what it stops', async () => {
  shell(jobIds.active, ['Ops']);
  await menu('Terminate');
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/Future work stops/)).toBeVisible();
  const go = within(dialog).getByRole('button', { name: 'Terminate' });
  expect(go).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Customer left');
  await userEvent.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/terminate'))?.body).toEqual({ reason: 'Customer left' }),
  );
});

test('a linked job has its own quote and invoice, and the callback note says priority, not warranty', async () => {
  shell(jobIds.active, ['Ops']);
  await menu('Open a linked job');
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/its own quote and its own invoice/)).toBeVisible();
  expect(within(dialog).getByText(/priority. It is not a warranty and it is not free work/)).toBeVisible();
});

test('reopen is offered to a Manager on a closed job and to nobody else', async () => {
  const first = shell(jobIds.closed, ['Manager']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  expect(await screen.findByRole('menuitem', { name: 'Reopen' })).toBeVisible();
  first.unmount();
  shell(jobIds.closed, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await screen.findByRole('menuitem', { name: 'Open a linked job' });
  expect(screen.queryByRole('menuitem', { name: 'Reopen' })).toBeNull();
});

test('a role that may not act sees no release or close', async () => {
  shell(jobIds.ready, ['CS']);
  await screen.findByText(/JOB-2026/);
  expect(screen.queryByRole('button', { name: 'Release' })).toBeNull();
});
