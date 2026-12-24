import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { exportIds } from '@/mocks/reports';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { ExportsPage } from './exports';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const app = (roles = ['Manager']) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <ExportsPage />
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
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
const seed = (...ids: { id: string; report?: string }[]) =>
  sessionStorage.setItem(
    'exports-asked',
    JSON.stringify(
      ids.map((i) => ({
        id: i.id,
        report: i.report ?? 'funnel',
        format: 'pdf',
        filters: { starts: '2026-11-24', ends: '2026-12-24' },
      })),
    ),
  );

test('format and filters are taken from the form and sent once', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Ask for the file' }));
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/exports'))?.body).toMatchObject({
      report: 'funnel',
      format: 'pdf',
      filters: expect.objectContaining({ starts: expect.any(String), ends: expect.any(String) }),
    }),
  );
  expect(await screen.findByText('Funnel · PDF')).toBeVisible();
});

test('a file that is being made says it is working and can be left', async () => {
  seed({ id: exportIds.running });
  app();
  expect(await screen.findByText('Working. You can leave this page.')).toBeVisible();
});

test('a ready file downloads through a fresh link and the link is not kept', async () => {
  seed({ id: exportIds.ready });
  const open = vi.spyOn(window, 'open').mockReturnValue(null);
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Download' }));
  await waitFor(() => expect(open).toHaveBeenCalledOnce());
  expect(open.mock.calls[0]![2]).toContain('noopener');
  expect(JSON.stringify(Object.entries(sessionStorage))).not.toMatch(/https?:/);
  open.mockRestore();
});

test('an expired file offers "Export again" and asks with the same report and filters', async () => {
  seed({ id: exportIds.expired, report: 'quality' });
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: 'Export again' }));
  await waitFor(() =>
    expect(sent.find((s) => s.path.endsWith('/exports'))?.body).toMatchObject({
      report: 'quality',
      filters: { starts: '2026-11-24', ends: '2026-12-24' },
    }),
  );
});

test('a permission lost in the meantime gives the denied state for that file', async () => {
  seed({ id: exportIds.denied });
  app();
  expect(await screen.findByText(/You do not have access|no access|not allowed/i)).toBeVisible();
});

test('the session keeps only the request: ids, the report and its filters', async () => {
  seed({ id: exportIds.ready });
  app();
  await screen.findByRole('button', { name: 'Download' });
  const kept = JSON.parse(sessionStorage.getItem('exports-asked')!) as Record<string, unknown>[];
  expect(Object.keys(kept[0]!).sort()).toEqual(['filters', 'format', 'id', 'report']);
});
