import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { EmergencyForm, resetEmergencyDraft } from './emergency-form';

const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  history.replaceState(null, '', '/');
  resetEmergencyDraft();
  localStorage.clear();
  sessionStorage.clear();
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
const app = () =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['CS'], permissions: [], expires_at: '' }}>
      <EmergencyForm />
    </SessionProvider>,
  );

async function fillCall(user: ReturnType<typeof userEvent.setup>, { place = true } = {}) {
  await user.tab();
  expect(screen.getByLabelText(/Phone number/)).toHaveFocus();
  await user.keyboard('010 1234 5678');
  await user.tab();
  await user.keyboard('Karim Adel');
  await user.selectOptions(await screen.findByLabelText('Make'), 'Kia');
  await user.selectOptions(await screen.findByLabelText('Model'), 'Sportage');
  await user.type(screen.getByLabelText(/Model year/), '2021');
  await user.type(screen.getByLabelText(/^Plate/), 'ABC 123');
  if (place) await user.type(screen.getByLabelText(/^Address/), 'Corniche, Smouha');
  await user.type(screen.getByLabelText(/Problem in the caller/), 'Engine stopped');
  await user.click(await screen.findByRole('checkbox', { name: /Tow/ }));
  // The six safety questions: focus the group, then one key each.
  for (const [i, key] of ['y', 'n', 'u', 'a', 'y', 'u'].entries()) {
    const groups = screen.getAllByRole('radiogroup').filter((g) => !g.getAttribute('aria-label'));
    groups[i]!.focus();
    await user.keyboard(key);
  }
  await user.click(screen.getByRole('radio', { name: 'Tow' }));
}

test('a whole call can be recorded with the keyboard, and unknown is a valid answer', async () => {
  const user = userEvent.setup();
  app();
  await fillCall(user);
  expect(screen.getByText('6 of 6 answered')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Record call' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/emergencies'))).toBe(true));
  const body = sent.find((s) => s.path.endsWith('/emergencies'))!.body as {
    phone: string;
    triage: Record<string, string>;
    address: string;
  };
  expect(body.phone).toBe('+201012345678');
  expect(body.triage).toMatchObject({
    starts: 'yes',
    smoke: 'no',
    leak: 'unknown',
    hot: 'na',
    fuel_smell: 'yes',
    road_hazard: 'unknown',
    preference: 'tow',
  });
  expect(await screen.findByText("Verify the caller's contact")).toBeVisible();
});

test('a missing place blocks saving and says why', async () => {
  const user = userEvent.setup();
  app();
  await fillCall(user, { place: false });
  await user.click(screen.getByRole('button', { name: 'Record call' }));
  expect(
    await screen.findByText('Add an address, or both latitude and longitude, before saving.'),
  ).toBeVisible();
  expect(sent).toEqual([]);
  await user.type(screen.getByLabelText(/^Latitude/), '31.2');
  await user.click(screen.getByRole('button', { name: 'Record call' }));
  expect(sent).toEqual([]);
  await user.type(screen.getByLabelText(/^Longitude/), '29.9');
  await user.click(screen.getByRole('button', { name: 'Record call' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/emergencies'))).toBe(true));
});

test('no personal data reaches any storage, and only safe answers survive a reload', async () => {
  const user = userEvent.setup();
  const { unmount } = app();
  await fillCall(user);
  const everything =
    JSON.stringify({ ...localStorage }) +
    JSON.stringify({ ...sessionStorage }) +
    document.cookie +
    JSON.stringify(history.state);
  for (const secret of ['01012345678', '+201012345678', 'Karim', 'ABC 123', 'Corniche'])
    expect(everything).not.toContain(secret);
  expect(everything).toContain('Engine stopped');
  unmount();
  app(); // a reload: same history entry, new page
  expect(await screen.findByLabelText(/Problem in the caller/)).toHaveValue('Engine stopped');
  expect(screen.getByLabelText(/Phone number/)).toHaveValue('');
  expect(screen.getByText('6 of 6 answered')).toBeVisible();
});

test('the next caller starts clean: answers of a call that was left do not carry over', async () => {
  const { unmount } = app();
  await fillCall(userEvent.setup());
  unmount();
  history.pushState(null, '', '/requests/emergency'); // opened again from the menu: a new entry
  app();
  expect(await screen.findByLabelText(/Problem in the caller/)).toHaveValue('');
  expect(screen.getByText('0 of 6 answered')).toBeVisible();
});

test('after saving, the contact is verified manually with evidence', async () => {
  const user = userEvent.setup();
  app();
  await fillCall(user);
  await user.click(screen.getByRole('button', { name: 'Record call' }));
  await user.click(await screen.findByRole('button', { name: 'Mark contact verified' }));
  expect(await screen.findByText('This field is required.')).toBeVisible();
  await user.type(screen.getByLabelText(/What you checked/), 'Called back, answered by the owner');
  await user.click(screen.getByRole('button', { name: 'Mark contact verified' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/verify-contact'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/verify-contact'))!.body).toEqual({
    method: 'manual',
    evidence: 'Called back, answered by the owner',
  });
  expect(within(document.body).getByRole('heading', { name: 'Contact verified' })).toBeVisible();
});
