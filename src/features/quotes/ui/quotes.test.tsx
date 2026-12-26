import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { jobIds } from '@/mocks/jobs';
import { loaded, quoteIds } from '@/mocks/quotes';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { JobQuotes, QuotePage, QuotesPage } from './quotes';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['Finance']) =>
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
  loaded.length = 0;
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

test('the list shows references and the totals the server returned', async () => {
  app(<QuotesPage />);
  const link = await screen.findByRole('link', { name: 'Q-2026-0001' });
  expect(link).toHaveAttribute('href', `/quotes/${quoteIds.draft}`);
  expect(within(link.closest('tr')!).getByText(/2,500\.00/)).toBeVisible();
  expect(screen.queryByText(/1,500\.00/)).toBeNull(); // the cost basis never reaches the list
});

test('the quotation page shows customer-facing figures apart from the Finance-only panel', async () => {
  app(<QuotePage id={quoteIds.draft} />);
  const lines = await screen.findByRole('table', { name: 'Lines' });
  expect(within(lines).getByText('Front brake pads')).toBeVisible();
  expect(within(lines).queryByText(/700\.00/)).toBeNull(); // line cost is not in the customer-facing table
  const panel = await screen.findByRole('region', { name: 'Finance only' });
  expect(within(panel).getByText(/1,500\.00/)).toBeVisible();
  expect(within(panel).getByText(/200\.00/)).toBeVisible();
  expect(within(panel).getByText(/700\.00/)).toBeVisible();
});

test('a session without Finance never loads the full quotation', async () => {
  app(<QuotePage id={quoteIds.draft} />, ['Technical']);
  expect(await screen.findByText('Only Finance can price a quotation.')).toBeVisible();
  await new Promise((r) => setTimeout(r, 100));
  expect(loaded).toEqual([]);
  expect(gets.some((g) => g.includes('/quotations'))).toBe(false);
});

test('Technical sends inputs and never opens the quotation list or the pricing form', async () => {
  app(<JobQuotes job={jobIds.active} />, ['Technical']);
  expect(await screen.findByRole('heading', { name: 'Send inputs to Finance' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Create a quotation' })).toBeNull();
  expect(gets.some((g) => g.endsWith('/quotations'))).toBe(false);
  await userEvent.selectOptions(await screen.findByLabelText(/^Work order/), 'WO-0001');
  await userEvent.click(screen.getByRole('button', { name: 'Send inputs to Finance' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/estimate-inputs'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/estimate-inputs'))!.body).toMatchObject({
    work: expect.any(String),
  });
});

test('no total appears while a quotation is being typed: the form has no total at all', async () => {
  app(<JobQuotes job={jobIds.active} />);
  const form = (await screen.findByRole('heading', { name: 'Create a quotation' })).closest('section')!;
  await userEvent.type(within(form).getByLabelText(/^Selling \(pounds\) 1/), '1200');
  await userEvent.type(within(form).getByLabelText(/^Cost \(pounds\) 1/), '700');
  expect(within(form).queryByText('Total')).toBeNull();
  expect(within(form).queryByText(/EGP/)).toBeNull();
});

test('saving sends every typed figure as minor units and nothing computed', async () => {
  app(<JobQuotes job={jobIds.active} />);
  const form = (await screen.findByRole('heading', { name: 'Create a quotation' })).closest('section')!;
  await userEvent.selectOptions(await within(form).findByLabelText(/^Work order 1/), 'WO-0001');
  await userEvent.type(within(form).getByLabelText(/^Description 1/), 'Front brake pads');
  await userEvent.type(within(form).getByLabelText(/^Unit 1/), 'set');
  await userEvent.type(within(form).getByLabelText(/^Cost \(pounds\) 1/), '700');
  await userEvent.type(within(form).getByLabelText(/^Selling \(pounds\) 1/), '1200');
  await userEvent.type(within(form).getByLabelText(/^Discount \(pounds\) 1/), '0');
  await userEvent.type(within(form).getByLabelText(/^Fee \(pounds\) 1/), '100');
  await userEvent.click(await within(form).findByRole('combobox', { name: /Pricing policy/ }));
  await userEvent.click(within(await screen.findByRole('listbox')).getAllByRole('option')[0]!);
  await userEvent.type(within(form).getByLabelText(/^Terms/), 'Valid for 10 days');
  await userEvent.type(within(form).getByLabelText(/^Expires/), '2026-12-30T12:00');
  await userEvent.type(within(form).getByLabelText(/^Deposit/), '500');
  await userEvent.click(within(form).getByRole('button', { name: 'Save draft' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save draft' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/quotes'))).toBe(true));
  const body = sent.find((s) => s.path.endsWith('/quotes'))!.body as {
    deposit: number;
    lines: Record<string, unknown>[];
  };
  expect(body.deposit).toBe(50000);
  expect(body.lines[0]).toMatchObject({ cost: 70000, selling: 120000, discount: 0, fee: 10000, qty: 1 });
  expect(Object.keys(body)).not.toContain('total');
});

test('an incomplete line blocks saving and says so', async () => {
  app(<JobQuotes job={jobIds.active} />);
  const form = (await screen.findByRole('heading', { name: 'Create a quotation' })).closest('section')!;
  await userEvent.click(within(form).getByRole('button', { name: 'Save draft' }));
  expect(await within(form).findByText('Add at least one complete line.')).toBeVisible();
  expect(sent).toEqual([]);
});

test('the labour price of the chosen diagnosis is shown before the inputs are sent', async () => {
  app(<JobQuotes job={jobIds.active} />, ['Technical']);
  await userEvent.type(await screen.findByLabelText(/^Diagnosis/), '00000000-0000-4000-8000-000000025001');
  expect(await screen.findByText(/450\.00/)).toBeVisible();
});
