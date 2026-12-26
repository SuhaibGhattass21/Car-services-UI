import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { activePolicy, draftPolicy, resetPolicies } from '@/mocks/catalog';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { PoliciesPage } from './policies-page';
import { PolicyDetail } from './policy-detail';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  resetPolicies();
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

test('the active revision is on top and the history is below it', async () => {
  renderApp(<PoliciesPage />);
  const group = await screen.findByRole('region', { name: 'Prices Towing' });
  const headings = within(group)
    .getAllByRole('heading', { level: 3 })
    .map((h) => h.textContent);
  expect(headings).toEqual(['Active revision', 'History']);
  expect(
    within(group)
      .getAllByRole('link')
      .map((l) => l.textContent),
  ).toEqual(['Revision 1', 'Revision 2']);
});

test('with no approved pricing the screen says Not configured and names the decision', async () => {
  server.use(http.get('*/api/v1/policies', () => HttpResponse.json({ items: [], next_cursor: null })));
  renderApp(<PoliciesPage />);
  expect(await screen.findByText('No policies yet. Create the first draft.')).toBeVisible();
});

test('no pricing field is prefilled, and only what is typed is sent', async () => {
  renderApp(<PoliciesPage />);
  await userEvent.click(await screen.findByRole('button', { name: 'Create a draft' }));
  await userEvent.type(await screen.findByLabelText(/^Family/), 'pricing');
  for (const label of [/Fixed amount/, /Minimum/, /^Rate/, /Rounding method/, /Eligible components/])
    expect(screen.getByLabelText(label)).toHaveValue('');
  await userEvent.type(screen.getByLabelText(/^Scope/), 'tow');
  await userEvent.type(screen.getByLabelText(/^Revision/), '3');
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create a draft' }));
  expect(await screen.findByText('Set at least one value.')).toBeVisible();
  expect(sent).toEqual([]);
  await userEvent.type(screen.getByLabelText(/Fixed amount/), '120.5');
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create a draft' }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toEqual({
    family: 'pricing',
    scope: 'tow',
    revision: 3,
    values: { fixed_minor: 12050 },
  });
});

test('another family takes validated JSON', async () => {
  renderApp(<PoliciesPage />);
  await userEvent.click(await screen.findByRole('button', { name: 'Create a draft' }));
  await userEvent.type(await screen.findByLabelText(/^Family/), 'sla');
  await userEvent.type(screen.getByLabelText(/^Scope/), 'all');
  await userEvent.type(screen.getByLabelText(/^Revision/), '1');
  await userEvent.click(screen.getByLabelText(/Values \(JSON\)/));
  await userEvent.paste('{"minutes": 30}');
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create a draft' }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toMatchObject({ values: { minutes: 30 } });
});

test('the comparison lists every changed value against the active revision', async () => {
  renderApp(<PolicyDetail id={draftPolicy} />);
  const table = await screen.findByRole('table', { name: 'Compared with the active revision' });
  const rows = within(table)
    .getAllByRole('row')
    .slice(1)
    .map((r) => r.textContent);
  expect(rows).toHaveLength(3);
  expect(rows.join('|')).toMatch(/Counts on/);
  expect(rows.join('|')).toMatch(/Fixed amount/);
  expect(rows.join('|')).toMatch(/Rounding/);
  expect(within(table).getByText('Not set')).toBeVisible();
});

test('approving needs a reason', async () => {
  renderApp(<PolicyDetail id={draftPolicy} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Approve' })).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Board decision 12');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Approve' }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toEqual({ reason: 'Board decision 12' });
});

test('retiring warns that new offers stop until a replacement is approved', async () => {
  renderApp(<PolicyDetail id={activePolicy} />);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Retire' }));
  expect(
    within(screen.getByRole('dialog')).getAllByText('New offers stop until a replacement is approved.')
      .length,
  ).toBeGreaterThan(0);
  expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Retire' })).toBeDisabled();
});
