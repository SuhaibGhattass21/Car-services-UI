import { screen, waitFor } from '@testing-library/react';
import { demo } from '@/mocks/demo';
import { people } from '@/mocks/demo/people';
import { signInAs, signOut } from '@/mocks/demo/sign-in';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ToastProvider } from '@/shared/ui/toast';
import { HomePage } from './home';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const quick = people.filter((p) => p.quick);
beforeEach(() => server.use(...demo));
afterEach(signOut);

test.each(quick.map((p) => [p.login!, p] as const))(
  '%s has a dashboard with figures and no error',
  async (_, p) => {
    const { container } = renderApp(
      <SessionProvider session={signInAs(p.login!)}>
        <ToastProvider>
          <HomePage shortcuts={[]} guided={false} />
        </ToastProvider>
      </SessionProvider>,
    );
    expect(await screen.findByRole('heading', { level: 1 })).toBeVisible();
    // The figures of the department, not the empty answer.
    await waitFor(() => expect(container.querySelectorAll('.text-3xl.ltr-data').length).toBeGreaterThan(2));
    if (p.level !== 'viewer') expect(screen.getByRole('heading', { name: 'Needs you now' })).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    // Costs and margins stay with Finance and the owner (R-11).
    if (!['owner', 'viewer'].includes(p.level) && p.department !== 'finance')
      expect(screen.queryByText(/margin|profit/i)).toBeNull();
  },
);
