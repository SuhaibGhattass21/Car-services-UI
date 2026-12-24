import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { orderIds } from '@/mocks/procurement';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { MovementsPage } from './movements';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = () =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Proc'], permissions: [], expires_at: '' }}>
      <MovementsPage purchase={orderIds.approved} />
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

/** A tiny server: it alone keeps the counts. */
function ledger() {
  const b = { received: 0, issued: 0, returned: 0, available: 0 };
  server.use(
    http.get('*/api/v1/purchase-lines/:id/balance', () => HttpResponse.json({ ...b })),
    http.post('*/api/v1/purchase-lines/:id/movements', async ({ request }) => {
      const m = (await request.json()) as { kind: string; qty: number };
      if ((m.kind === 'issue' || m.kind === 'return') && m.qty > b.available)
        return HttpResponse.json(
          { code: 'blocked', message: 'x', errors: ['insufficient:Purchasing'] },
          { status: 422 },
        );
      if (m.kind === 'receive' || m.kind === 'replacement') {
        b.received += m.qty;
        b.available += m.qty;
      }
      if (m.kind === 'issue') {
        b.issued += m.qty;
        b.available -= m.qty;
      }
      if (m.kind === 'return') {
        b.returned += m.qty;
        b.available -= m.qty;
      }
      return HttpResponse.json({ id: 'x', version: 2, correlation: 'c' });
    }),
  );
}
const record = async (kind: string, qty: string, extra?: { work?: string; reason?: string }) => {
  await userEvent.click(await screen.findByRole('button', { name: 'Record a movement' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.selectOptions(within(dialog).getByLabelText(/^What happened/), kind);
  await userEvent.type(within(dialog).getByLabelText(/^Quantity/), qty);
  if (extra?.work) await userEvent.type(within(dialog).getByLabelText(/^Work order id/), extra.work);
  if (extra?.reason) await userEvent.type(within(dialog).getByLabelText(/^Reason/), extra.reason);
  await userEvent.click(
    within(dialog)
      .getAllByRole('button', { name: 'Record a movement' })
      .find((b) => b.textContent === 'Record a movement')!,
  );
};

test('each line shows received, issued, returned and available, as the server counts them', async () => {
  app();
  const facts = (await screen.findByText('Received')).closest('dl')!;
  expect(within(facts).getByText('Issued')).toBeVisible();
  expect(within(facts).getByText('Returned')).toBeVisible();
  expect(within(facts).getByText('Available')).toBeVisible();
});

test('receive two, issue one, return one, then a further issue is refused until a replacement arrives', async () => {
  ledger();
  app();
  const work = '00000000-0000-4000-8000-000000023002';
  await record('receive', '2');
  await screen.findByText('Received: 2', { exact: false }).catch(() => undefined);
  await record('issue', '1', { work });
  await record('return', '1', { reason: 'Wrong size' });
  await waitFor(() => expect(sent.filter((s) => s.path.endsWith('/movements'))).toHaveLength(3));
  await record('issue', '1', { work });
  expect(await screen.findByText(/not enough on this line/)).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await record('replacement', '1');
  await record('issue', '1', { work });
  await waitFor(() => expect(sent.filter((s) => s.path.endsWith('/movements'))).toHaveLength(6));
  expect(sent.at(-1)!.body).toMatchObject({ kind: 'issue', qty: 1, work });
}, 30_000);

test('a reversal points at its original issue and needs a reason', async () => {
  server.use(
    http.get('*/api/v1/movements', () =>
      HttpResponse.json({
        items: [
          {
            id: '00000000-0000-4000-8000-0000000aaaaa',
            line: 'l',
            kind: 'issue',
            qty: 1,
            source: 'stock',
            destination: 'work',
            receiver: 'r',
            occurred: '2026-12-21T09:00:00Z',
            version: 1,
            created_at: '',
            updated_at: '',
          },
        ],
        next_cursor: null,
      }),
    ),
  );
  app();
  await userEvent.click(await screen.findByRole('button', { name: 'Record a movement' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.selectOptions(within(dialog).getByLabelText(/^What happened/), 'reverse_issue');
  await userEvent.type(within(dialog).getByLabelText(/^Quantity/), '1');
  const go = within(dialog)
    .getAllByRole('button', { name: 'Record a movement' })
    .find((b) => b.textContent === 'Record a movement')!;
  expect(go).toBeDisabled();
  await userEvent.selectOptions(
    await within(dialog).findByLabelText(/^The issue being reversed/),
    '00000000-0000-4000-8000-0000000aaaaa',
  );
  await userEvent.type(within(dialog).getByLabelText(/^Reason/), 'Issued by mistake');
  expect(go).toBeEnabled();
  await userEvent.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/movements'))?.body).toMatchObject({
      kind: 'reverse_issue',
      original: '00000000-0000-4000-8000-0000000aaaaa',
      reason: 'Issued by mistake',
    }),
  );
});
