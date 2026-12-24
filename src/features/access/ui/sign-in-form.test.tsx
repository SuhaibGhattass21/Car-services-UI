import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setUrl, currentUrl } from '@/mocks/navigation';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SignInForm } from './sign-in-form';

vi.mock('next/navigation', () => import('@/mocks/navigation'));

beforeEach(() => setUrl('/sign-in'));
const sent: unknown[] = [];
beforeEach(() => {
  sent.length = 0;
  server.events.on('request:start', async ({ request }) => {
    if (request.url.endsWith('/auth/staff')) sent.push(await request.clone().json());
  });
});
afterEach(() => server.events.removeAllListeners());

test('both steps work by keyboard alone, and the second factor is asked only when the server asks', async () => {
  const user = userEvent.setup();
  renderApp(<SignInForm />);
  await user.tab();
  expect(screen.getByLabelText(/Login/)).toHaveFocus();
  await user.keyboard('mfa');
  await user.tab();
  await user.keyboard('secret{Enter}');
  const code = await screen.findByLabelText(/Verification code/);
  expect(code).toHaveFocus();
  await user.keyboard('123456{Enter}');
  await waitFor(() => expect(currentUrl()).toBe('/'));
  expect(sent).toEqual([
    { login: 'mfa', password: 'secret' },
    { login: 'mfa', password: 'secret', second_factor: '123456' },
  ]);
});

test('a wrong login and a wrong password read the same, and the error is announced', async () => {
  const user = userEvent.setup();
  renderApp(<SignInForm />);
  await user.type(screen.getByLabelText(/Login/), 'nobody');
  await user.type(screen.getByLabelText(/Password/), 'wrong{Enter}');
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('The login or the password is not correct.');
  server.use(
    http.post('*/api/v1/auth/staff', () =>
      HttpResponse.json({ code: 'no_such_user', message: 'x' }, { status: 401 }),
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The login or the password is not correct.');
});

test('empty fields are announced and sent nowhere', async () => {
  renderApp(<SignInForm />);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Check the marked fields.');
  expect(sent).toEqual([]);
});

test('it goes back to where the person was heading, but never to another site', async () => {
  setUrl('/sign-in?next=%2Fjobs%2F7');
  renderApp(<SignInForm />);
  await userEvent.type(screen.getByLabelText(/Login/), 'ops');
  await userEvent.type(screen.getByLabelText(/Password/), 'pw{Enter}');
  await waitFor(() => expect(currentUrl()).toBe('/jobs/7'));
});

test('an address that leaves the site is ignored', async () => {
  setUrl('/sign-in?next=%2F%2Fevil.example');
  renderApp(<SignInForm />);
  await userEvent.type(screen.getByLabelText(/Login/), 'ops');
  await userEvent.type(screen.getByLabelText(/Password/), 'pw{Enter}');
  await waitFor(() => expect(currentUrl()).toBe('/'));
});

test('Caps Lock is hinted while typing the password', async () => {
  renderApp(<SignInForm />);
  const password = screen.getByLabelText(/Password/);
  password.focus();
  await userEvent.keyboard('{CapsLock>}a{/CapsLock}');
  expect(await screen.findByText('Caps Lock is on.')).toBeVisible();
});
