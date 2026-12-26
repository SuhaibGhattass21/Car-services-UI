import { QueryClient } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { handleUnauthorized } from '@/shared/api/unauthorized';
import { Allow, RequireRoles } from '@/shared/session';
import { SessionGate } from './session-gate';

vi.mock('@/shared/api/unauthorized', () => ({ handleUnauthorized: vi.fn() }));

const as = (roles: string) =>
  server.use(
    http.get('*/api/v1/auth/me', () =>
      HttpResponse.json({
        actor_id: '00000000-0000-4000-8000-000000000001',
        roles: roles.split(','),
        permissions: [],
        expires_at: '2099-01-01T00:00:00Z',
      }),
    ),
  );

test('nothing renders until the session is known, then the page appears', async () => {
  as('Ops');
  renderApp(
    <SessionGate>
      <p>Secret page</p>
    </SessionGate>,
  );
  expect(screen.queryByText('Secret page')).toBeNull();
  expect(await screen.findByText('Secret page')).toBeVisible();
});

test('signed out never shows the page and goes to sign-in', async () => {
  server.use(
    http.get('*/api/v1/auth/me', () =>
      HttpResponse.json({ code: 'unauthenticated', message: '' }, { status: 401 }),
    ),
  );
  renderApp(
    <SessionGate>
      <p>Secret page</p>
    </SessionGate>,
  );
  await waitFor(() => expect(handleUnauthorized).toHaveBeenCalled());
  expect(screen.queryByText('Secret page')).toBeNull();
});

test('a server that does not answer is said so, with a way to sign-in, and never blames the role', async () => {
  server.use(http.get('*/api/v1/auth/me', () => new HttpResponse(null, { status: 404 })));
  renderApp(
    <SessionGate>
      <p>Secret page</p>
    </SessionGate>,
  );
  expect(await screen.findByText('The portal cannot reach its server')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Go to sign-in' })).toHaveAttribute('href', '/sign-in');
  expect(screen.queryByText(/role/)).toBeNull();
});

test('Allow hides what a role cannot use and RequireRoles shows the denied screen', async () => {
  as('CS');
  renderApp(
    <SessionGate>
      <Allow roles={['Ops']}>
        <button>Dispatch</button>
      </Allow>
      <Allow roles={['CS']}>
        <button>Call customer</button>
      </Allow>
      <RequireRoles roles={['Finance']}>
        <p>Ledger</p>
      </RequireRoles>
    </SessionGate>,
  );
  expect(await screen.findByRole('button', { name: 'Call customer' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Dispatch' })).toBeNull();
  expect(screen.getByText('You do not have access to this')).toBeVisible();
  expect(screen.queryByText('Ledger')).toBeNull();
});

test('a 401 mid-use empties the cache and goes to sign-in with where the person was', async () => {
  const { handleUnauthorized: real } =
    await vi.importActual<typeof import('@/shared/api/unauthorized')>('@/shared/api/unauthorized');
  const client = new QueryClient();
  client.setQueryData(['requests', 'list'], { items: [{ id: 'secret' }] });
  const go = vi.fn();
  real(client, { path: '/jobs/7?tab=quotes', go });
  expect(client.getQueryCache().getAll()).toHaveLength(0);
  expect(go).toHaveBeenCalledWith('/sign-in?next=%2Fjobs%2F7%3Ftab%3Dquotes');
});

test('sign-in itself is never redirected to itself', async () => {
  const { handleUnauthorized: real } =
    await vi.importActual<typeof import('@/shared/api/unauthorized')>('@/shared/api/unauthorized');
  const go = vi.fn();
  real(new QueryClient(), { path: '/sign-in?next=%2F', go });
  expect(go).not.toHaveBeenCalled();
});
