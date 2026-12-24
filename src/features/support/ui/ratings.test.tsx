import { screen, within } from '@testing-library/react';
import { renderApp } from '@/mocks/render';
import { SessionProvider } from '@/shared/session';
import { RatingsPage } from './ratings';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = () =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['CS'], permissions: [], expires_at: '' }}>
      <RatingsPage />
    </SessionProvider>,
  );

test('unanswered invitations are counted apart from scores, and the average is provisional while some are open', async () => {
  app();
  const summary = (await screen.findByRole('heading', { name: 'Average score' })).closest('section')!;
  expect(await within(summary).findByText('3')).toBeVisible();
  expect(summary).toHaveTextContent(/Answers\s*2/);
  expect(summary).toHaveTextContent(/Invited, not answered\s*2/);
  expect(within(summary).getByText('Provisional: some invitations are still open')).toBeVisible();
});

test('a score is always shown with how many answered, and unanswered rows say so', async () => {
  app();
  expect(await screen.findAllByText('Not answered yet')).toHaveLength(2);
  expect(screen.getByText('Quick and clear')).toBeVisible();
});

test('only a low score offers "Open a case", carrying the job', async () => {
  app();
  const buttons = await screen.findAllByRole('link', { name: 'Open a case' });
  expect(buttons).toHaveLength(1);
  expect(buttons[0]).toHaveAttribute(
    'href',
    expect.stringContaining('/support?job=00000000-0000-4000-8000-000000020002'),
  );
  expect(screen.getByText('Low score')).toBeVisible();
});
