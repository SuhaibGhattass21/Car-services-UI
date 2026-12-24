import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { claimIds } from '@/mocks/support';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ClaimPage, WarrantiesPage } from './warranties';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (ui: React.ReactElement, roles = ['CS']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      {ui}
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

test('the provider’s terms are shown word for word', async () => {
  app(<WarrantiesPage />);
  await userEvent.click(await screen.findByRole('button', { name: 'As recorded' }));
  const quote = await screen.findByText(/12 months or 20,000 km/);
  expect(quote.textContent).toBe('12 months or 20,000 km,\nparts only.\nNo cover for wear items.');
});

test('a claim shows the terms next to the issue', async () => {
  app(<ClaimPage id={claimIds.pending} />);
  expect(await screen.findByText('Pads worn after two weeks')).toBeVisible();
  expect(await screen.findByText(/12 months or 20,000 km/)).toBeVisible();
});

test('a claim without recorded terms says "No provider warranty recorded"', async () => {
  app(<ClaimPage id={claimIds.noCover} />);
  expect(await screen.findByText('No provider warranty recorded')).toBeVisible();
});

test('the callback window is never shown as cover', async () => {
  app(<ClaimPage id={claimIds.noCover} />);
  expect(await screen.findByText(/It is not a warranty and not free work/)).toBeVisible();
  expect(document.body).not.toHaveTextContent(/covered by the callback|free repair/i);
});

test('a claim is reviewed first and then decided, by the Manager only', async () => {
  const user = userEvent.setup();
  const first = app(<ClaimPage id={claimIds.pending} />, ['CS']);
  await screen.findByText('Pads worn after two weeks');
  expect(screen.queryByRole('button', { name: 'Review' })).toBeNull();
  first.unmount();
  const second = app(<ClaimPage id={claimIds.pending} />, ['Manager']);
  await user.click(await screen.findByRole('button', { name: 'Review' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/^Eligibility/), 'Within the provider period');
  await user.click(
    within(dialog)
      .getAllByRole('button', { name: 'Review' })
      .find((b) => b.textContent === 'Review')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/review'))?.body).toEqual({
      eligibility: 'Within the provider period',
    }),
  );
  second.unmount();
  app(<ClaimPage id={claimIds.reviewed} />, ['Manager']);
  await user.click(await screen.findByRole('button', { name: 'Decide' }));
  const d = await screen.findByRole('dialog');
  await user.type(within(d).getByLabelText(/^Resolution/), 'Replace pads');
  await user.click(
    within(d)
      .getAllByRole('button', { name: 'Accept' })
      .find((b) => b.textContent === 'Accept')!,
  );
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/decide'))?.body).toMatchObject({
      decision: 'accept',
      resolution: 'Replace pads',
      eligibility: 'Inside the provider period',
    }),
  );
});

test('a decided claim offers nothing more', async () => {
  app(<ClaimPage id={claimIds.done} />, ['Manager']);
  await screen.findByText('Replaced under provider terms');
  expect(screen.queryByRole('button', { name: 'Decide' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Review' })).toBeNull();
});
