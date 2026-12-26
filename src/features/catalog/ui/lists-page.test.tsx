import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { ListsPage } from './lists-page';

const sent: { method: string; path: string; body: unknown }[] = [];
beforeEach(() => {
  sent.length = 0;
  server.events.on('request:start', async ({ request }) => {
    if (request.method !== 'GET')
      sent.push({
        method: request.method,
        path: new URL(request.url).pathname,
        body: await request
          .clone()
          .json()
          .catch(() => null),
      });
  });
});
afterEach(() => server.events.removeAllListeners());

test('lists the families and nests models under their make', async () => {
  renderApp(<ListsPage />);
  const nav = await screen.findByRole('navigation', { name: 'Lists' });
  expect(within(nav).getByText('Car colours')).toBeVisible();
  await userEvent.click(within(nav).getByText('Car models'));
  const items = within(screen.getByRole('region', { name: 'Options' })).getAllByRole('listitem');
  expect(items.length).toBe(3);
  expect(items[0]).toHaveTextContent('Cerato');
});

test('a missing translation blocks saving', async () => {
  renderApp(<ListsPage />);
  await userEvent.click(await screen.findByRole('button', { name: 'Add option' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Save option' }));
  expect((await screen.findAllByText('This field is required.')).length).toBeGreaterThanOrEqual(3);
  await userEvent.type(screen.getByLabelText(/^Code/), 'blue');
  await userEvent.type(screen.getByLabelText(/English label/), 'Blue');
  await userEvent.click(screen.getByRole('button', { name: 'Save option' }));
  expect(sent).toEqual([]);
  await userEvent.type(screen.getByLabelText(/Arabic label/), 'أزرق');
  await userEvent.click(screen.getByRole('button', { name: 'Save option' }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toMatchObject({ label_en: 'Blue', label_ar: 'أزرق', code: 'blue', active: true });
});

test('merge names both options before it runs', async () => {
  renderApp(<ListsPage />);
  const nav = await screen.findByRole('navigation', { name: 'Lists' });
  await userEvent.click(within(nav).getByText('Car makes'));
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Kia' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Merge' }));
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByText('Kia (kia)')).toBeVisible();
  const confirm = within(dialog).getByRole('button', { name: 'Merge' });
  expect(confirm).toBeDisabled();
  await userEvent.selectOptions(within(dialog).getByLabelText(/Keep this option/), 'Toyota (toyota)');
  expect(within(dialog).getAllByText('Toyota (toyota)').length).toBeGreaterThan(0);
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Duplicate');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.path).toContain('/references/');
  expect(sent[0]!.body).toMatchObject({ family: 'make', reason: 'Duplicate' });
});

test('archiving an option still in use explains what blocks it', async () => {
  server.use(
    http.post('*/api/v1/records/:id/archive', () =>
      HttpResponse.json(
        { code: 'in_use', message: 'x', errors: ['active_vehicles:Customer Service'] },
        { status: 422 },
      ),
    ),
  );
  renderApp(<ListsPage />);
  const nav = await screen.findByRole('navigation', { name: 'Lists' });
  await userEvent.click(within(nav).getByText('Car makes'));
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Kia' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }));
  await userEvent.type(screen.getByLabelText(/Reason/), 'Retired');
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive' }));
  expect(await screen.findByText('This cannot go ahead yet')).toBeVisible();
  expect(screen.getByText(/Owned by Customer Service/)).toBeVisible();
});
