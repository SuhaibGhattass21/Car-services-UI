import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { LiveMap } from './live-map';

const marks: { id: string; status: string; kind: string }[][] = [];
vi.mock('@/shared/map/map', () => ({
  Map: ({
    marks: m,
    trace,
  }: {
    marks: { id: string; status: string; kind: string }[];
    trace?: unknown[];
  }) => {
    marks.push(m);
    return <div data-testid="map" data-trace={trace?.length ?? 0} />;
  },
}));
const app = (roles = ['Ops']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <LiveMap />
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  marks.length = 0;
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

test('the list alone says what each thing is, how fresh it is, and when it was seen', async () => {
  app();
  const list = await screen.findByRole('region', { name: 'Vehicles' });
  const rows = await within(list).findAllByRole('listitem');
  expect(rows).toHaveLength(4);
  expect(rows[0]).toHaveTextContent(/Live, /);
  expect(rows[1]).toHaveTextContent(/Last seen, .*14 min/);
  expect(rows[3]).toHaveTextContent('No location source, no reading yet');
});

test('stale and unavailable are told apart in words, not only by colour', async () => {
  app();
  const list = await screen.findByRole('region', { name: 'Vehicles' });
  await within(list).findAllByRole('listitem');
  expect(within(list).getByText(/Last seen/)).toBeVisible();
  expect(within(list).getByText(/No location source/)).toBeVisible();
  expect(within(list).getAllByText(/Live,/)).toHaveLength(2);
});

test('customers’ cars are named as such, apart from company units', async () => {
  app();
  const list = await screen.findByRole('region', { name: 'Vehicles' });
  await within(list).findAllByRole('listitem');
  expect(within(list).getAllByText('Fleet unit').length).toBeGreaterThan(0);
  expect(within(list).getByText("Customer's car, not a company unit")).toBeVisible();
});

test('only readings with a position become marks, each with its kind and status', async () => {
  app();
  await screen.findByRole('region', { name: 'Vehicles' });
  await waitFor(() => expect(marks.at(-1)?.length).toBe(3));
  const last = marks.at(-1)!;
  expect(last.map((m) => m.status).sort()).toEqual(['live', 'live', 'stale']);
  expect(last.find((m) => m.kind === 'vehicle')).toBeDefined();
});

test('tracing a vehicle over a period draws its route', async () => {
  app();
  await userEvent.click((await screen.findAllByRole('button', { name: 'Trace' }))[0]!);
  const show = await screen.findByRole('button', { name: 'Show the route' });
  expect(show).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/^From/), '2026-12-20T10:00');
  await userEvent.type(screen.getByLabelText(/^Until/), '2026-12-20T11:00');
  await userEvent.click(show);
  expect(await screen.findByText('2 readings')).toBeVisible();
  await waitFor(() => expect(screen.getByTestId('map')).toHaveAttribute('data-trace', '2'));
});

test('a tracking session follows exactly one subject', async () => {
  app();
  await userEvent.click(await screen.findByRole('button', { name: 'Start a tracking session' }));
  const section = await screen.findByRole('dialog');
  const start = within(section).getByRole('button', { name: 'Start tracking' });
  expect(start).toBeDisabled();
  await userEvent.type(within(section).getByLabelText(/^Id/), '00000000-0000-4000-8000-000000009801');
  await userEvent.type(within(section).getByLabelText(/^Device/), 'GPS-7');
  await userEvent.type(
    within(section).getByLabelText(/Who allowed it/),
    '00000000-0000-4000-8000-000000000001',
  );
  expect(start).toBeEnabled();
  await userEvent.click(start);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/tracking'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/tracking'))!.body).toEqual({
    unit: '00000000-0000-4000-8000-000000009801',
    device: 'GPS-7',
    authority: '00000000-0000-4000-8000-000000000001',
  });
});

test('ending a session needs a reason', async () => {
  app();
  await userEvent.click((await screen.findAllByRole('button', { name: 'End session' }))[0]!);
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'End session' })).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Job finished');
  await userEvent.click(within(dialog).getByRole('button', { name: 'End session' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/end'))).toBe(true));
});

test('authorising a source is for Operations only', async () => {
  const { unmount } = app(['Fleet']);
  await screen.findByRole('region', { name: 'Vehicles' });
  expect(screen.queryByRole('button', { name: 'Authorise a source' })).toBeNull();
  unmount();
  app(['Ops']);
  expect(await screen.findByRole('button', { name: 'Authorise a source' })).toBeVisible();
});
