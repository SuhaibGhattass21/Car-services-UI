import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { jobIds, workIds } from '@/mocks/jobs';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { JobWork, WorkOrderPage, WorkOrdersPage } from './work-orders';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['Ops']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
const gets: string[] = [];
beforeEach(() => {
  sent.length = 0;
  gets.length = 0;
  server.events.on('request:start', async ({ request }) => {
    const path = new URL(request.url).pathname;
    if (request.method === 'GET') gets.push(path);
    else
      sent.push({
        path,
        body: await request
          .clone()
          .json()
          .catch(() => null),
      });
  });
});
afterEach(() => server.events.removeAllListeners());

test('the list shows each work order with its state', async () => {
  app(<WorkOrdersPage />);
  expect(await screen.findByRole('link', { name: 'WO-0001' })).toHaveAttribute(
    'href',
    `/work-orders/${workIds.pending}`,
  );
});

test('a pending order offers Authorise only; start is not offered before authorisation', async () => {
  app(<WorkOrderPage id={workIds.pending} />);
  expect(await screen.findByRole('button', { name: 'Authorise' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Start work' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Complete work' })).toBeNull();
});

test('an authorised order offers Start, a running one offers Complete', async () => {
  const first = app(<WorkOrderPage id={workIds.authorized} />, ['Workshop']);
  expect(await screen.findByRole('button', { name: 'Start work' })).toBeVisible();
  first.unmount();
  app(<WorkOrderPage id={workIds.running} />, ['Workshop']);
  expect(await screen.findByRole('button', { name: 'Complete work' })).toBeVisible();
});

test('a workshop cannot authorise', async () => {
  app(<WorkOrderPage id={workIds.pending} />, ['Workshop']);
  await screen.findByText('Replace front brake pads');
  expect(screen.queryByRole('button', { name: 'Authorise' })).toBeNull();
});

test('a refused step names what is missing and who owns it, and sends the authorisation once', async () => {
  server.use(
    http.post('*/api/v1/work-orders/:id/transition', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['quote_not_accepted:Customer service'] },
        { status: 422 },
      ),
    ),
  );
  app(<WorkOrderPage id={workIds.pending} />, ['Technical']);
  await userEvent.click(await screen.findByRole('button', { name: 'Authorise' }));
  await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Authorise' }));
  expect(await screen.findByText('This cannot go ahead yet')).toBeVisible();
  expect(screen.getByText(/Owned by Customer service/)).toBeVisible();
  expect(sent.filter((s) => s.path.endsWith('/transition'))).toHaveLength(1);
});

test('completing says quality is next and asks for evidence', async () => {
  app(<WorkOrderPage id={workIds.running} />, ['Workshop']);
  await userEvent.click(await screen.findByRole('button', { name: 'Complete work' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/Quality control comes next/)).toBeVisible();
  expect(within(dialog).getByRole('group', { name: 'Evidence of the finished work' })).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Complete work' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/transition'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/transition'))!.body).toEqual({ event: 'complete' });
});

test('a completed order says quality control is next', async () => {
  app(<WorkOrderPage id={workIds.done} />);
  expect(await screen.findByText('Quality control is next')).toBeVisible();
});

test('the specification shows no price, and the page never asks for a quote or invoice', async () => {
  app(<WorkOrderPage id={workIds.pending} />, ['Workshop']);
  expect(await screen.findByText('Front brake pads')).toBeVisible();
  const spec = screen.getByRole('heading', { name: 'Approved specification' }).closest('section')!;
  expect(spec.textContent).toContain('Bosch');
  expect(spec.textContent).not.toMatch(/70,?000|900|990|EGP|cost|selling|total/i);
  expect(gets.some((g) => /quote|invoice|payment|cost/.test(g))).toBe(false);
});

test('reassigning keeps the reason and the new workshop', async () => {
  app(<WorkOrderPage id={workIds.authorized} />, ['Ops']);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Reassign workshop' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Reassign workshop' })).toBeDisabled();
  await userEvent.click(await within(dialog).findByRole('combobox', { name: /Workshop/ }));
  await userEvent.click(within(await screen.findByRole('listbox')).getAllByRole('option')[0]!);
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Bay is full');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Reassign workshop' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/assign'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/assign'))!.body).toMatchObject({ reason: 'Bay is full' });
});

test('the job tab lists the job’s work orders and Operations can add one', async () => {
  app(<JobWork job={jobIds.active} request="00000000-0000-4000-8000-000000010009" />);
  expect(await screen.findByRole('link', { name: /WO-0001/ })).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'New work order' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'New work order' })).toBeDisabled();
});

import { reportWork } from '@/mocks/quality';

test('finished work shows the quality result to the people who did it', async () => {
  app(<WorkOrderPage id={reportWork.critical} />, ['Workshop']);
  const box = (await screen.findByRole('heading', { name: 'Quality result' })).closest('section')!;
  expect(within(box).getByText('Brake pedal sinks')).toBeVisible();
  expect(within(box).getByText(/A safety point failed/)).toBeVisible();
});

test('finished work that nobody checked yet says quality is next', async () => {
  app(<WorkOrderPage id={workIds.done} />, ['Workshop']);
  expect(await screen.findByText(/quality/i, { selector: '[role=status]' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Quality result' })).toBeNull();
});
