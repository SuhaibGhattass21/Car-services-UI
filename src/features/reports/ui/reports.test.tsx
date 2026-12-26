import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { SessionProvider } from '@/shared/session';
import { ReportPage, ReportsIndex } from './reports';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['Manager']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );

test('the index lists the reports a role may read, and money reports only for Finance or the Executive', () => {
  const m = app(<ReportsIndex />, ['Manager']);
  expect(screen.getByRole('link', { name: 'Funnel' })).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Profitability' })).toBeNull();
  m.unmount();
  app(<ReportsIndex />, ['Finance']);
  expect(screen.getByRole('link', { name: 'Profitability' })).toBeVisible();
});

test('no data shows no rate, never a zero percent', async () => {
  app(<ReportPage keyName="quality" />);
  expect(await screen.findByText('No rate: there is nothing to measure yet')).toBeVisible();
  expect(document.body).not.toHaveTextContent(/0\s?%|0 percent/);
});

test('a figure shows its number, its unit and how many records stand behind it', async () => {
  app(<ReportPage keyName="response" />);
  expect((await screen.findAllByText('18 minutes'))[0]).toBeVisible();
  expect(screen.getAllByText('From 120 records').length).toBeGreaterThan(0);
});

test('a provisional figure says so while the period is open, and the chart equals its table', async () => {
  const user = userEvent.setup();
  app(<ReportPage keyName="funnel" />);
  expect(await screen.findByText('Provisional: the period is still open')).toBeVisible();
  await user.click(await screen.findByRole('button', { name: 'Show as a table' }));
  const table = within(screen.getByRole('region', { name: /· table/ })).getByRole('table');
  expect(
    within(table)
      .getAllByRole('row')
      .slice(1)
      .map((r) => r.textContent),
  ).toEqual(['Calls received200', 'Requests confirmed120', 'Jobs closed90']);
});

test('the manager’s evaluation and the measured output stay in separate sections', async () => {
  app(<ReportPage keyName="workforce" />);
  const evaluation = (await screen.findByRole('heading', { name: 'The manager’s evaluation' })).closest(
    'section',
  )!;
  const measured = screen.getByRole('heading', { name: 'Measured output' }).closest('section')!;
  expect(evaluation).not.toBe(measured);
  expect(within(evaluation).getByText('Manager’s rating')).toBeVisible();
  expect(within(evaluation).queryByText('Tasks done')).toBeNull();
  expect(within(measured).getByText('Tasks done')).toBeVisible();
});

test('an Executive alone sees the numbers and no drill-down link', async () => {
  const a = app(<ReportPage keyName="funnel" />, ['Executive']);
  await screen.findByText('Provisional: the period is still open');
  expect(screen.queryByRole('link', { name: 'Open the records' })).toBeNull();
  a.unmount();
  app(<ReportPage keyName="funnel" />, ['Manager']);
  expect(await screen.findByRole('link', { name: 'Open the records' })).toBeVisible();
});

test('a report outside the role says so and asks nothing', async () => {
  app(<ReportPage keyName="profitability" />, ['Manager']);
  expect(await screen.findByText('This report is not part of your role.')).toBeVisible();
});
