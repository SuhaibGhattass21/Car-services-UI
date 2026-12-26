import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { signInAs, signOut } from '@/mocks/demo/sign-in';
import { renderApp } from '@/mocks/render';
import { SessionProvider } from '@/shared/session';
import { PhoneMenu, Sidebar } from './sidebar';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (login: string, ui: React.ReactElement) =>
  renderApp(<SessionProvider session={signInAs(login)}>{ui}</SessionProvider>);
afterEach(signOut);

test('the menu shows the person’s pages, and the locked ones of the department with a lock', async () => {
  app('cs.staff', <Sidebar collapsed={false} />);
  const menu = screen.getByRole('navigation', { name: 'Main menu' });
  expect(within(menu).getByRole('link', { name: /Customers/ })).toBeVisible();
  expect(within(menu).getByRole('link', { name: /Vehicles.*Locked/ })).toBeInTheDocument();
  expect(within(menu).queryByRole('link', { name: /Settlements/ })).toBeNull();
});

test('on a phone the same menu opens as a drawer', async () => {
  app('cs.staff', <PhoneMenu />);
  expect(screen.queryByRole('dialog')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: /menu/i }));
  const drawer = await screen.findByRole('dialog');
  expect(within(drawer).getByRole('link', { name: /Customers/ })).toBeVisible();
});
