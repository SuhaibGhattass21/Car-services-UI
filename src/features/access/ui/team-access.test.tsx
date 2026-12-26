import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { grantsOf, quickAccounts, sessionFor } from '@/mocks/demo/access';
import { demo } from '@/mocks/demo';
import { people } from '@/mocks/demo/people';
import { signInAs, signOut } from '@/mocks/demo/sign-in';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ToastProvider } from '@/shared/ui/toast';
import { LockedPage } from './locked-page';
import { QuickAccounts } from './quick-accounts';
import { TeamAccess } from './team-access';

const by = (login: string) => people.find((p) => p.login === login)!;
const groups = [
  {
    id: 'service',
    name: 'Customer service',
    pages: ['emergency', 'customers', 'vehicles', 'support'].map((id) => ({ id, name: `Page ${id}` })),
  },
  {
    id: 'finance',
    name: 'Finance',
    pages: ['payments', 'invoices', 'adjustments'].map((id) => ({ id, name: `Page ${id}` })),
  },
];
/** Signed in to the sample company as one of its people. */
const as = (login: string, ui: React.ReactElement) =>
  renderApp(
    <SessionProvider session={signInAs(login)}>
      <ToastProvider>{ui}</ToastProvider>
    </SessionProvider>,
  );
const open = (login: string) => async () => {
  await userEvent.click(await screen.findByRole('button', { name: new RegExp(login) }));
};
beforeEach(() => server.use(...demo));
afterEach(signOut);

test('a department head sees only the people of the department and turns a page on for an employee', async () => {
  as('cs.admin', <TeamAccess groups={groups} />);
  await open('Youssef Samir')();
  expect(screen.queryByText('Peter Maher')).toBeNull();
  const page = await screen.findByRole('switch', { name: 'Page vehicles' });
  expect(page).not.toBeChecked();
  await userEvent.click(page);
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Page vehicles' })).toBeChecked());
  expect(grantsOf(by('cs.staff')).find((g) => g.page === 'vehicles')).toMatchObject({
    on: true,
    by: by('cs.admin').id,
  });
});

test('a head cannot change a restricted page or their own pages, and gets no page of another department', async () => {
  as('finance.admin', <TeamAccess groups={groups} />);
  await open('Peter Maher')();
  expect(await screen.findByRole('switch', { name: 'Page adjustments' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Show pages of other departments' })).toBeNull();
  await open('Ghada Sobhy')();
  for (const s of await screen.findAllByRole('switch')) expect(s).toBeDisabled();
});

test('the Super Admin gives a restricted page and a page of another department', async () => {
  as('super.admin', <TeamAccess groups={groups} />);
  await open('Peter Maher')();
  await userEvent.click(await screen.findByRole('switch', { name: 'Page adjustments' }));
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Page adjustments' })).toBeChecked());
  await userEvent.click(screen.getByRole('button', { name: 'Show pages of other departments' }));
  await userEvent.click(screen.getByRole('switch', { name: 'Page customers' }));
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Page customers' })).toBeChecked());
});

test('an employee asks for a locked page, the head says yes, and the page is open', async () => {
  const asking = as('cs.staff', <LockedPage page="jobs" name="Jobs" />);
  await userEvent.type(await screen.findByLabelText(/Why/), 'Callers ask about their job');
  await userEvent.click(screen.getByRole('button', { name: /Ask/ }));
  expect(await screen.findByText('Your request is waiting for an answer')).toBeVisible();
  asking.unmount();
  as('cs.admin', <TeamAccess groups={groups} />);
  const list = await screen.findByRole('region', { name: 'Waiting for your answer' });
  const mine = within(list).getByText('Callers ask about their job').closest('li')!;
  await userEvent.click(within(mine).getByRole('button', { name: 'Turn it on' }));
  await waitFor(() => expect(sessionFor(by('cs.staff')).permissions).toContain('page:jobs'));
});

test('one press on an account hands over its login, password and code', async () => {
  const used = vi.fn();
  renderApp(<QuickAccounts accounts={quickAccounts()} onUse={used} />);
  expect(screen.getAllByRole('button')).toHaveLength(16);
  await userEvent.click(screen.getByRole('button', { name: /أدهم منصور|Adham Mansour/ }));
  expect(used).toHaveBeenCalledWith({
    login: 'super.admin',
    password: expect.any(String),
    second_factor: expect.any(String),
  });
});
