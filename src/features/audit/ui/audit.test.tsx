import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { auditIds } from '@/mocks/audit';
import { renderApp } from '@/mocks/render';
import { SessionProvider } from '@/shared/session';
import { AuditEventPage, AuditPage } from './audit';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['SA'], permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );

test('the list shows when, who and what, and offers only reading', async () => {
  app(<AuditPage />);
  expect(await screen.findByText('policy.publish')).toBeVisible();
  expect(screen.queryByRole('button', { name: /edit|delete|save|add/i })).toBeNull();
});

test('the detail shows only the fields that changed, before and after', async () => {
  app(<AuditEventPage id={auditIds.changed} />);
  const table = await screen.findByRole('table', { name: 'What changed' });
  expect(within(table).getByText('deposit.percent')).toBeVisible();
  expect(within(table).getByText('20')).toBeVisible();
  expect(within(table).getByText('30')).toBeVisible();
  expect(within(table).queryByText('name')).toBeNull();
});

test('hidden values stay hidden and are marked as such', async () => {
  app(<AuditEventPage id={auditIds.hidden} />);
  const table = await screen.findByRole('table', { name: 'What changed' });
  const phone = within(table).getByText('phone').closest('tr')!;
  expect(within(phone).getAllByText('Hidden')).toHaveLength(2);
  expect(table).not.toHaveTextContent(/redacted|\*\*\*/);
  expect(screen.getByText('The server hides this value. It cannot be shown here.')).toBeVisible();
});

test('the correlation id copies with one click', async () => {
  const write = vi.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true });
  app(<AuditEventPage id={auditIds.changed} />);
  await user.click(await screen.findByRole('button', { name: 'Copy' }));
  await waitFor(() => expect(write).toHaveBeenCalledWith('00000000-0000-4000-8000-000000049900'));
});
