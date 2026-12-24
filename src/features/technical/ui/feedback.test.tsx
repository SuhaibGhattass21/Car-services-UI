import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetFeedback } from '@/mocks/technical';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { workIds } from '@/mocks/jobs';
import { SessionProvider } from '@/shared/session';
import { FeedbackPage } from './feedback';

const app = (roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <FeedbackPage work={workIds.running} />
    </SessionProvider>,
  );
const gets: string[] = [];
beforeEach(() => {
  gets.length = 0;
  resetFeedback();
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'GET') gets.push(new URL(request.url).pathname);
  });
});
afterEach(() => server.events.removeAllListeners());

test('a writer gets a form and a receipt, never a list, and the text is not shown back', async () => {
  app(['Workshop']);
  await userEvent.type(await screen.findByLabelText(/^Findings/), 'The bay lift is faulty MARKER-1');
  await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
  expect(await screen.findByText('Feedback sent', { selector: 'p' })).toBeVisible();
  expect(screen.queryByText(/MARKER-1/)).toBeNull();
  expect(screen.queryByRole('region', { name: 'Restricted' })).toBeNull();
  expect(gets.some((g) => g.endsWith('/feedback'))).toBe(false);
});

test('findings are required', async () => {
  app(['Technical']);
  await userEvent.click(await screen.findByRole('button', { name: 'Send feedback' }));
  expect(await screen.findByText('This field is required.')).toBeVisible();
});

test('a reader gets the list under a Restricted band and cannot write', async () => {
  const writer = app(['Workshop']);
  await userEvent.type(await screen.findByLabelText(/^Findings/), 'Lift faulty MARKER-2');
  await userEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
  await screen.findByText('Feedback sent', { selector: 'p' });
  writer.unmount();
  app(['Ops']);
  const band = await screen.findByRole('region', { name: 'Restricted' });
  expect(within(band).getByText(/never appears in search, exports/)).toBeVisible();
  expect(await within(band).findByText('Lift faulty MARKER-2')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Send feedback' })).toBeNull();
});

test('a role that neither writes nor reads sees an empty page and asks for nothing', async () => {
  app(['CS']);
  await screen.findByRole('heading', { name: 'Workshop feedback' });
  await new Promise((r) => setTimeout(r, 80));
  expect(screen.queryByRole('region', { name: 'Restricted' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Send feedback' })).toBeNull();
  expect(gets.some((g) => g.includes('feedback'))).toBe(false);
  await waitFor(() => expect(true).toBe(true));
});
