import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { asked, providerIds } from '@/mocks/procurement';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { PartnerPage, PartnersPage } from './partners';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  asked.commercial = 0;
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

test('the directory groups workshops, suppliers and tow partners with what they do', async () => {
  app(<PartnersPage />, ['Ops']);
  for (const h of ['Workshops', 'Suppliers', 'Tow partners'])
    expect(await screen.findByRole('heading', { name: h })).toBeVisible();
  expect(screen.getByText('Brakes · Electrical')).toBeVisible();
});

test('Operations never requests the commercial operation, and sees no prices or terms', async () => {
  app(<PartnerPage id={providerIds.workshop} />, ['Ops']);
  expect(await screen.findByText('Delta Garage')).toBeVisible();
  await waitFor(() => expect(screen.getByText('Brakes · Electrical')).toBeVisible());
  expect(screen.queryByRole('heading', { name: 'Commercial terms' })).toBeNull();
  expect(document.body).not.toHaveTextContent(/Net 14 days|1,200/);
  expect(asked.commercial).toBe(0);
});

test('Finance reads the terms through their own section; Procurement also sees the compatible makes', async () => {
  const first = app(<PartnerPage id={providerIds.workshop} />, ['Finance']);
  expect(await screen.findByText('Net 14 days')).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Compatible makes' })).toBeNull();
  first.unmount();
  app(<PartnerPage id={providerIds.workshop} />, ['Proc']);
  expect(await screen.findByRole('heading', { name: 'Compatible makes' })).toBeVisible();
  expect(await screen.findByText('Net 14 days')).toBeVisible();
  expect(asked.commercial).toBeGreaterThan(0);
});

test('there is no invite or login for a partner anywhere', async () => {
  app(<PartnerPage id={providerIds.workshop} />, ['Proc']);
  await screen.findByText('Delta Garage');
  expect(screen.getByText(/Partners have no account here/)).toBeVisible();
  expect(screen.queryByRole('button', { name: /invite|login|sign in|password/i })).toBeNull();
});

test('Procurement adds a partner with a valid phone; Operations has no add button', async () => {
  const user = userEvent.setup();
  const first = app(<PartnersPage />, ['Ops']);
  await screen.findByRole('heading', { name: 'Workshops' });
  expect(screen.queryByRole('button', { name: 'Add a partner' })).toBeNull();
  first.unmount();
  app(<PartnersPage />, ['Proc']);
  await user.click(await screen.findByRole('button', { name: 'Add a partner' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/^Name/), 'Nile Tires');
  await user.type(within(dialog).getByLabelText(/^Phone/), '01001112223');
  await user.type(within(dialog).getByLabelText(/^Address/), 'Montaza');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Add a partner' })
      .find((b) => b.textContent === 'Add a partner')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/providers'))?.body).toMatchObject({
      name: 'Nile Tires',
      phone: '+201001112223',
      kind: 'workshop',
      internal: false,
    }),
  );
});
