import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setUrl } from '@/mocks/navigation';
import { renderApp } from '@/mocks/render';
import { Button } from './button';
import { Facts, JobStage, RecordHeader, RouteTabs } from './record';
import { Timeline } from './timeline';

vi.mock('next/navigation', () => import('@/mocks/navigation'));

test('the header has one primary button; the other actions wait in a menu', async () => {
  const other = vi.fn();
  renderApp(
    <RecordHeader
      reference="JOB-2026-000118"
      hazard
      plate="س ط ع 4821"
      at="2026-12-20T09:14:00Z"
      primary={<Button variant="primary">Assign team</Button>}
      actions={[
        { id: 'hold', label: 'Put on hold', onSelect: other },
        { id: 'cancel', label: 'Cancel job', onSelect: other, danger: true },
      ]}
    />,
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('JOB-2026-000118');
  expect(screen.getByText('Road hazard')).toBeVisible();
  expect(screen.getAllByRole('button')).toHaveLength(2); // the primary and the menu, never more
  expect(screen.queryByText('Put on hold')).toBeNull();
  screen.getByRole('button', { name: 'More actions' }).focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Put on hold' }));
  expect(other).toHaveBeenCalledOnce();
});

test('the job stage names the current stop and any note', () => {
  renderApp(<JobStage job="active" custody="held" workOrders={['in_progress']} reopened />);
  const current = within(screen.getByRole('list', { name: 'Job progress' })).getByText('In repair');
  expect(current.closest('li')).toHaveAttribute('aria-current', 'step');
  expect(screen.getByText('Reopened')).toBeVisible();
});

test('facts show label and value pairs', () => {
  renderApp(<Facts items={[{ label: 'Coordinator', value: 'Mona' }]} />);
  expect(screen.getByText('Coordinator')).toBeVisible();
  expect(screen.getByText('Mona')).toBeVisible();
});

test('tabs are links and the current route is marked', () => {
  setUrl('/jobs/1/quotes');
  renderApp(
    <RouteTabs
      tabs={[
        { href: '/jobs/1', label: 'Overview' },
        { href: '/jobs/1/quotes', label: 'Quotes' },
      ]}
    />,
  );
  expect(screen.getByRole('link', { name: 'Quotes' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/jobs/1');
});

test('the timeline lists newest first with actor and exact Cairo time', () => {
  renderApp(
    <Timeline
      entries={[
        { id: 'a', at: '2026-12-20T09:00:00Z', actor: 'Mona', text: 'Request received' },
        { id: 'b', at: '2026-12-20T10:30:00Z', actor: 'System', text: 'Team assigned', tone: 'success' },
      ]}
    />,
  );
  const items = screen.getAllByRole('listitem');
  expect(items[0]).toHaveTextContent('Team assigned');
  expect(items[0]).toHaveTextContent('System');
  expect(items[0]).toHaveTextContent('12:30'); // 10:30Z is 12:30 in Cairo in winter
  expect(items[1]).toHaveTextContent('Request received');
});
