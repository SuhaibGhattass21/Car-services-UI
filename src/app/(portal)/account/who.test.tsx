import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sessions } from '@/features/access/ui/sessions';
import { demo } from '@/mocks/demo';
import { signInAs, signOut } from '@/mocks/demo/sign-in';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ToastProvider } from '@/shared/ui/toast';
import { Who } from './who';

const app = (login: string, ui: React.ReactElement) =>
  renderApp(
    <SessionProvider session={signInAs(login)}>
      <ToastProvider>{ui}</ToastProvider>
    </SessionProvider>,
  );
beforeEach(() => server.use(...demo));
afterEach(signOut);

const list = (title: string) => within(screen.getByRole('heading', { name: title }).closest('section')!);

test('an employee sees who they are, what they can open, and what they can ask for', () => {
  app('cs.staff', <Who />);
  expect(within(screen.getByRole('region', { name: 'You' })).getByText('Customer Service')).toBeVisible();
  expect(list('Pages you can open').getByRole('link', { name: 'Customers' })).toBeVisible();
  expect(list('Pages you can ask for').getByRole('link', { name: 'Vehicles' })).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Partner payments' })).toBeNull();
});

test('nothing is locked for the head of a department', () => {
  app('cs.admin', <Who />);
  expect(screen.queryByRole('heading', { name: 'Pages you can ask for' })).toBeNull();
});

test('another device can be ended, this one cannot', async () => {
  app('cs.staff', <Sessions />);
  expect(await screen.findByText('This device')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'End session' }));
  await vi.waitFor(() => expect(screen.queryByText('Safari on iPhone')).toBeNull());
  expect(screen.getByText('Chrome on Windows')).toBeVisible();
});
