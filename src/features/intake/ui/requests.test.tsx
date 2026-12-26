import { screen, within } from '@testing-library/react';
import { requestIds } from '@/mocks/requests';
import { renderApp } from '@/mocks/render';
import { SessionProvider } from '@/shared/session';
import { RequestPage } from './request-page';
import { RequestsPage } from './requests-page';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );

test('the queue shows priority and hazard as two separate columns', async () => {
  app(<RequestsPage />, ['CS']);
  const table = await screen.findByRole('table', { name: 'Requests' });
  const headers = within(table)
    .getAllByRole('columnheader')
    .map((h) => h.textContent);
  expect(headers).toEqual(expect.arrayContaining(['Priority', 'Hazard']));
  const hazardRow = (await within(table).findByRole('link', { name: 'REQ-2026-000407' })).closest('tr')!;
  expect(within(hazardRow).getByText('Scheduled')).toBeVisible();
  expect(within(hazardRow).getByText('Road hazard')).toBeVisible();
  const emergencyRow = within(table).getByRole('link', { name: 'REQ-2026-000401' }).closest('tr')!;
  expect(within(emergencyRow).getByText('Emergency')).toBeVisible();
  expect(within(emergencyRow).queryByText('Road hazard')).toBeNull();
});

const steps: [string, string, string[], RegExp, boolean][] = [
  ['submitted', requestIds.submitted, ['Ops'], /Review the request and propose/, true],
  ['submitted', requestIds.submitted, ['CS'], /Review the request and propose/, false],
  ['fees', requestIds.fees, ['Ops'], /The customer accepts the first charge/, false],
  ['held', requestIds.held, ['Finance'], /Verify the deposit/, true],
  ['held', requestIds.held, ['Ops'], /Verify the deposit/, false],
  ['confirmed', requestIds.confirmed, ['Ops'], /a job exists/, false],
  ['cancelled', requestIds.cancelled, ['CS'], /Closed/, false],
];
test.each(steps)('a %s request shows its next step to %j (mine: %s)', async (_s, id, roles, text, mine) => {
  app(<RequestPage id={id} />, roles);
  const waiting = await screen.findByRole('region', { name: 'Waiting for' });
  expect(within(waiting).getByText(text)).toBeVisible();
  expect(!!within(waiting).queryByText('Your step')).toBe(mine);
});

test('who owns the step is named', async () => {
  app(<RequestPage id={requestIds.held} />, ['CS']);
  expect(await screen.findByRole('heading', { name: 'Waiting for Finance' })).toBeVisible();
});

test('Operations sees the blockers with their department, and the open hold', async () => {
  app(<RequestPage id={requestIds.held} />, ['Ops']);
  expect(await screen.findByText('The deposit is not confirmed yet')).toBeVisible();
  expect(screen.getByText(/Owned by Finance/)).toBeVisible();
  expect(await screen.findByText('Deposit not verified')).toBeVisible();
  expect(screen.getByText('Next: Verify the transfer')).toBeVisible();
});

test('a role that cannot read the conversion check never asks for it', async () => {
  app(<RequestPage id={requestIds.held} />, ['CS']);
  await screen.findByRole('region', { name: 'Waiting for' });
  expect(screen.queryByText('What is blocking confirmation')).toBeNull();
});

test('the page shows hazard as its own flag beside, not instead of, priority', async () => {
  app(<RequestPage id={requestIds.hazard} />, ['Ops']);
  expect(await screen.findByText('Road hazard')).toBeVisible();
  expect(screen.getAllByText('Scheduled').length).toBeGreaterThan(0);
});
