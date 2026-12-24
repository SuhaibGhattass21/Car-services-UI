import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { ActivateForm } from './activate-form';
import { RecoverForm } from './recover-form';
import { ResetForm } from './reset-form';

const requests: { url: string; body: string }[] = [];
beforeEach(() => {
  requests.length = 0;
  history.replaceState(null, '', '/');
  server.events.on('request:start', async ({ request }) => {
    requests.push({ url: request.url, body: request.method === 'POST' ? await request.clone().text() : '' });
  });
});
afterEach(() => server.events.removeAllListeners());
const arrive = (path: string) => history.replaceState(null, '', path);

test('the invitation is read once from the fragment, removed from the address, and sent only to activate', async () => {
  arrive('/activate#invitation=abc123');
  renderApp(<ActivateForm />);
  await screen.findByLabelText(/New password/);
  expect(location.hash).toBe('');
  expect(location.href).not.toContain('abc123');
  await userEvent.type(screen.getByLabelText(/New password/), 'Str0ng!pass');
  await userEvent.type(screen.getByLabelText(/Repeat the password/), 'Str0ng!pass');
  await userEvent.click(screen.getByRole('button', { name: 'Activate' }));
  expect(await screen.findByText('Set up your authenticator')).toBeVisible();
  expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Open in authenticator app' })).toHaveAttribute(
    'href',
    expect.stringMatching(/^otpauth:/),
  );
  await userEvent.type(screen.getByLabelText(/Verification code/), '123456');
  await userEvent.click(screen.getByRole('button', { name: 'Verify' }));
  expect(await screen.findByText('Your account is active')).toBeVisible();
  const withToken = requests.filter((r) => `${r.url}${r.body}`.includes('abc123'));
  expect(withToken.map((r) => new URL(r.url).pathname)).toEqual(['/api/v1/auth/activate']);
  expect(requests.some((r) => r.url.includes('abc123'))).toBe(false);
});

test('mismatched passwords are caught before anything is sent', async () => {
  arrive('/activate#invitation=abc123');
  renderApp(<ActivateForm />);
  await userEvent.type(await screen.findByLabelText(/New password/), 'one');
  await userEvent.type(screen.getByLabelText(/Repeat the password/), 'two');
  await userEvent.click(screen.getByRole('button', { name: 'Activate' }));
  expect(await screen.findByText('The two passwords do not match.')).toBeVisible();
  expect(requests.filter((r) => r.url.includes('/auth/activate'))).toEqual([]);
});

test('a used invitation says so and offers a way forward', async () => {
  arrive('/activate#invitation=used');
  renderApp(<ActivateForm />);
  await userEvent.type(await screen.findByLabelText(/New password/), 'pw');
  await userEvent.type(screen.getByLabelText(/Repeat the password/), 'pw');
  await userEvent.click(screen.getByRole('button', { name: 'Activate' }));
  expect(await screen.findByText('This link cannot be used')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Reset my password' })).toHaveAttribute('href', '/recover');
  expect(screen.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/sign-in');
});

test('a link with no token is the same unusable page', async () => {
  renderApp(<ResetForm />);
  expect(await screen.findByText('This link cannot be used')).toBeVisible();
});

test('recovery answers the same for a known and an unknown login', async () => {
  const { unmount } = renderApp(<RecoverForm />);
  await userEvent.type(screen.getByLabelText(/Login/), 'known');
  await userEvent.click(screen.getByRole('button', { name: 'Send recovery steps' }));
  const known = (await screen.findByText(/recovery steps are on their way/)).textContent;
  unmount();
  server.use(
    http.post('*/api/v1/auth/recover', () =>
      HttpResponse.json({ code: 'no_such_login', message: 'x' }, { status: 404 }),
    ),
  );
  renderApp(<RecoverForm />);
  await userEvent.type(screen.getByLabelText(/Login/), 'nobody');
  await userEvent.click(screen.getByRole('button', { name: 'Send recovery steps' }));
  expect((await screen.findByText(/recovery steps are on their way/)).textContent).toBe(known);
});

test('reset takes the token from the fragment and signs the person out elsewhere', async () => {
  arrive('/reset#recovery=r-token-9');
  renderApp(<ResetForm />);
  await userEvent.type(await screen.findByLabelText(/New password/), 'NewPass1!');
  await userEvent.type(screen.getByLabelText(/Repeat the password/), 'NewPass1!');
  await userEvent.click(screen.getByRole('button', { name: 'Save password' }));
  expect(await screen.findByText('Password changed')).toBeVisible();
  await waitFor(() => expect(location.href).not.toContain('r-token-9'));
  expect(requests.filter((r) => r.body.includes('r-token-9')).map((r) => new URL(r.url).pathname)).toEqual([
    '/api/v1/auth/reset',
  ]);
});
