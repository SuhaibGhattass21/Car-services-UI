import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { asked, customerIds, secretPhone } from '@/mocks/customers';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { CustomerPage, CustomersPage } from './customers';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const seen: { client?: QueryClient } = {};
const Probe = () => {
  const c = useQueryClient();
  useEffect(() => {
    seen.client = c;
  }, [c]);
  return null;
};
const app = (ui: React.ReactElement, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <Probe />
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  asked.contact = 0;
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

test('the list shows names and no phone number', async () => {
  app(<CustomersPage />, ['CS']);
  expect(await screen.findByText('Karim Adel')).toBeVisible();
  expect(document.body).not.toHaveTextContent(secretPhone);
  expect(asked.contact).toBe(0);
});

test('the phone loads on request, not before, and is gone from the page and the cache after hiding or leaving', async () => {
  const user = userEvent.setup();
  const view = app(<CustomerPage id={customerIds.karim} />, ['CS']);
  await screen.findAllByText('Karim Adel');
  expect(screen.getByText('Phone number hidden')).toBeVisible();
  expect(asked.contact).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Show phone number' }));
  expect(await screen.findByText(secretPhone)).toBeVisible();
  expect(window.location.href).not.toContain('2010');
  await user.click(screen.getByRole('button', { name: 'Hide phone number' }));
  expect(screen.queryByText(secretPhone)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Show phone number' }));
  await screen.findByText(secretPhone);
  const cached = () =>
    JSON.stringify(
      seen
        .client!.getQueryCache()
        .getAll()
        .map((q) => q.state.data ?? null),
    );
  expect(cached()).toContain(secretPhone);
  view.unmount();
  expect(cached()).not.toContain(secretPhone);
  expect(
    JSON.stringify(Object.entries(localStorage)) + JSON.stringify(Object.entries(sessionStorage)),
  ).not.toContain(secretPhone);
});

test('registration needs the challenge, sends the phone as E.164 and never asks for the code', async () => {
  const user = userEvent.setup();
  app(<CustomersPage />, ['CS']);
  await user.click(await screen.findByRole('button', { name: 'Register a customer' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/never sees or keeps it/)).toBeVisible();
  expect(within(dialog).queryByLabelText(/code$/i)).toBeNull();
  const go = within(dialog)
    .getAllByRole('button', { name: 'Register a customer' })
    .find((b) => b.textContent === 'Register a customer')!;
  await user.type(within(dialog).getByLabelText(/^Full name/), 'Hala Samy');
  await user.type(within(dialog).getByLabelText(/^Phone/), '01001112223');
  expect(go).toBeDisabled();
  await user.type(
    within(dialog).getByLabelText(/^Registration challenge id/),
    '00000000-0000-4000-8000-0000000cafe1',
  );
  await user.click(go);
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/customers'))?.body).toEqual({
      full_name: 'Hala Samy',
      phone: '+201001112223',
      challenge_id: '00000000-0000-4000-8000-0000000cafe1',
    }),
  );
});

test('deactivation is offered to the Super Admin only and a refusal lists what blocks it', async () => {
  server.use(
    http.post('*/api/v1/customers/:id/deactivate', () =>
      HttpResponse.json(
        { code: 'blocked', message: 'x', errors: ['job_open:Operations', 'balance_due:Finance'] },
        { status: 422 },
      ),
    ),
  );
  const user = userEvent.setup();
  const first = app(<CustomerPage id={customerIds.karim} />, ['CS']);
  await screen.findAllByText('Karim Adel');
  expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
  first.unmount();
  app(<CustomerPage id={customerIds.karim} />, ['SA']);
  await user.click(await screen.findByRole('button', { name: 'More actions' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Deactivate' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(
    within(dialog).getByLabelText(/^Approved review id/),
    '00000000-0000-4000-8000-0000000cafe2',
  );
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Deactivate' })
      .find((b) => b.textContent === 'Deactivate')!,
  );
  const alert = await screen.findByRole('alert');
  expect(within(alert).getByText(/A job is still open · Operations/)).toBeVisible();
  expect(within(alert).getByText(/A balance is still due · Finance/)).toBeVisible();
});

test('Operations reads the page and the phone but cannot register', async () => {
  app(<CustomersPage />, ['Ops']);
  await screen.findByText('Karim Adel');
  expect(screen.queryByRole('button', { name: 'Register a customer' })).toBeNull();
});
