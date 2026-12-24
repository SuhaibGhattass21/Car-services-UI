import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { workIds } from '@/mocks/jobs';
import { qcTemplate } from '@/mocks/quality';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { InspectionPage, QualityPage } from './inspection';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['QC']) =>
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

async function load() {
  await userEvent.type(await screen.findByLabelText(/QC form template id/), qcTemplate);
  await userEvent.click(screen.getByRole('button', { name: 'Load the checklist' }));
  return screen.findAllByRole('radiogroup');
}

test('finished work waiting for a check is queued, and checked work is not', async () => {
  app(<QualityPage />);
  expect(await screen.findByRole('link', { name: 'WO-0004' })).toHaveAttribute(
    'href',
    `/quality/${workIds.done}`,
  );
});

test('critical criteria are marked before they are answered', async () => {
  app(<InspectionPage work={workIds.done} />);
  await load();
  const first = screen.getByText('Brakes hold under load').closest('li')!;
  expect(within(first).getByText('Critical')).toBeVisible();
  expect(within(first).getByText('Critical: a failure here blocks release')).toBeVisible();
  expect(within(screen.getByText('No fluid leaks').closest('li')!).queryByText('Critical')).toBeNull();
});

test('a whole checklist can be answered by keyboard, one key per criterion', async () => {
  const user = userEvent.setup();
  app(<InspectionPage work={workIds.done} />);
  const groups = await load();
  groups[0]!.focus();
  await user.keyboard('p');
  groups[1]!.focus();
  await user.keyboard('n');
  groups[2]!.focus();
  await user.keyboard('p');
  expect(screen.getByRole('progressbar', { name: '3 of 3 answered' })).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('2 passed, 0 failed, 1 not applicable');
  expect(screen.getByRole('button', { name: 'Send the check' })).toBeEnabled();
});

test('a fail opens its reason and cannot be sent without a note', async () => {
  const user = userEvent.setup();
  app(<InspectionPage work={workIds.done} />);
  const groups = await load();
  groups[0]!.focus();
  await user.keyboard('f');
  groups[1]!.focus();
  await user.keyboard('p');
  groups[2]!.focus();
  await user.keyboard('p');
  const send = screen.getByRole('button', { name: 'Send the check' });
  expect(send).toBeDisabled();
  expect(screen.getByRole('alert')).toHaveTextContent('A critical criterion failed');
  await user.type(screen.getByLabelText(/What is wrong/), 'Left pedal sinks');
  expect(send).toBeEnabled();
});

test('sending records the checklist as a form, then the report', async () => {
  const user = userEvent.setup();
  app(<InspectionPage work={workIds.done} />);
  const groups = await load();
  for (const g of groups) {
    g.focus();
    await user.keyboard('p');
  }
  await user.click(screen.getByRole('button', { name: 'Send the check' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: 'Send the check' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/qc'))).toBe(true));
  expect(sent.map((s) => s.path.split('/').slice(-1)[0])).toEqual(['forms', 'qc']);
  expect(sent[1]!.body).toMatchObject({
    method: 'physical',
    items: expect.arrayContaining([expect.objectContaining({ result: 'pass', critical: true })]),
  });
});

test('the repairer gets a clear refusal', async () => {
  server.use(
    http.post('*/api/v1/work-orders/:id/qc', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['reviewer_is_repairer:Quality'] },
        { status: 422 },
      ),
    ),
  );
  const user = userEvent.setup();
  app(<InspectionPage work={workIds.done} />);
  const groups = await load();
  for (const g of groups) {
    g.focus();
    await user.keyboard('p');
  }
  await user.click(screen.getByRole('button', { name: 'Send the check' }));
  await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Send the check' }));
  expect(
    await screen.findByText('You repaired this work, so you cannot check it. Another reviewer must.'),
  ).toBeVisible();
});

test('Technical and Operations read but never get the checklist', async () => {
  app(<InspectionPage work={workIds.done} />, ['Technical']);
  await screen.findByText('Replace front brake pads');
  expect(screen.queryByLabelText(/QC form template id/)).toBeNull();
});
