import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { invoiceIds } from '@/mocks/billing';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { InvoicePage, JobMoney } from './invoices';
import { PrintInvoice } from './print';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Finance'], permissions: [], expires_at: '' }}>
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
  const q = (n: number, d: string) => ({
    id: `00000000-0000-4000-8000-00000000900${n}`,
    description: d,
    selling: 100_000,
  });
  server.use(
    http.get('*/api/v1/quotations', () =>
      HttpResponse.json({ items: [{ id: 'q', state: 'accepted', job: 'j' }], next_cursor: null }),
    ),
    http.get('*/api/v1/quote-lines', () =>
      HttpResponse.json({ items: [q(1, 'Brake pads'), q(3, 'Rotor')], next_cursor: null }),
    ),
    http.get('*/api/v1/fee-offers', () =>
      HttpResponse.json({ items: [{ id: 'o', state: 'accepted' }], next_cursor: null }),
    ),
    http.get('*/api/v1/fee-components', () =>
      HttpResponse.json({
        items: [{ id: '00000000-0000-4000-8000-000000009002', description: 'Call-out', amount: 50_000 }],
        next_cursor: null,
      }),
    ),
  );
});
afterEach(() => server.events.removeAllListeners());

test('a charge already invoiced cannot be picked', async () => {
  app(<JobMoney job="00000000-0000-4000-8000-000000020001" />);
  const taken = await screen.findByRole('checkbox', { name: 'Brake pads' });
  expect(taken).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: 'Call-out' })).toBeDisabled();
  expect(screen.getAllByText('Already on an invoice')).toHaveLength(2);
  expect(screen.getByRole('checkbox', { name: 'Rotor' })).toBeEnabled();
});

test('picking a free charge creates a draft with only that charge', async () => {
  const user = userEvent.setup();
  app(<JobMoney job="00000000-0000-4000-8000-000000020001" />);
  await user.click(await screen.findByRole('checkbox', { name: 'Rotor' }));
  await user.click(screen.getByRole('button', { name: 'Create the draft' }));
  await user.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: 'Create the draft' }),
  );
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/invoices'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/invoices'))!.body).toEqual({
    source_lines: ['00000000-0000-4000-8000-000000009003'],
    fee_components: [],
  });
});

test('a draft is issued once, after the dialog states what it freezes', async () => {
  const user = userEvent.setup();
  app(<InvoicePage id={invoiceIds.draft} />);
  await user.click(await screen.findByRole('button', { name: 'Issue' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/freezes this version/)).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Issue' }));
  await waitFor(() => expect(sent.filter((s) => s.path.endsWith('/issue'))).toHaveLength(1));
});

test('a correction needs a reason and replaces the old version; the page shows the difference', async () => {
  const user = userEvent.setup();
  app(<InvoicePage id={invoiceIds.revised} />);
  const diff = await screen.findByRole('heading', { name: 'What the correction changes' });
  const list = diff.closest('section')!;
  await waitFor(() => expect(within(list).getByText('discount')).toBeVisible());
  expect(within(list).getByText('line:Line 1')).toBeVisible();
  expect(screen.getByText('Revision 2')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'More actions' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Make a correction' }));
  const dialog = await screen.findByRole('dialog');
  const go = within(dialog).getByRole('button', { name: 'Make a correction' });
  expect(go).toBeDisabled();
  await user.type(within(dialog).getByLabelText(/Reason/), 'Wrong discount');
  await user.click(go);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/invoices'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/invoices'))!.body).toMatchObject({
    previous: invoiceIds.revised,
    reason: 'Wrong discount',
  });
});

test('the printed page holds no cost, margin or internal note, in either language', async () => {
  app(<PrintInvoice id={invoiceIds.issued} />);
  expect(await screen.findByRole('table', { name: 'Lines' })).toBeVisible();
  const page = screen.getByRole('article');
  for (const w of [/cost/i, /margin/i, /internal/i, /markup/i]) expect(page).not.toHaveTextContent(w);
  expect(await within(page).findByRole('region', { name: 'Receipt' })).toBeVisible();
});
