import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { readyService, resetServices, resetTemplates, unreadyService } from '@/mocks/catalog';
import { resetPolicies } from '@/mocks/catalog';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { ServiceDetail } from './service-detail';
import { ServicesPage } from './services-page';

vi.mock('next/navigation', () => import('@/mocks/navigation'));
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  resetServices();
  resetTemplates();
  resetPolicies();
  sent.length = 0;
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

test('the list shows services with their names and state', async () => {
  renderApp(<ServicesPage />);
  expect(await screen.findAllByRole('link', { name: 'Basic tow' })).toHaveLength(2);
});

test('the checklist lists exactly what is missing, and Activate is off until it is complete', async () => {
  renderApp(<ServiceDetail id={unreadyService} />);
  const list = await screen.findByRole('list', { name: 'Ready to activate?' });
  await waitFor(() => expect(within(list).getAllByText('Still needed').length).toBeGreaterThan(0));
  const todo = within(list)
    .getAllByText('Still needed')
    .map((e) => e.parentElement!.textContent);
  expect(todo.join('|')).toMatch(/quality check/);
  expect(todo.join('|')).toMatch(/pricing policy/);
  expect(todo.join('|')).toMatch(/vehicle is eligible/);
  expect(screen.getByRole('button', { name: 'Activate' })).toBeDisabled();
});

test('a complete service can be activated', async () => {
  renderApp(<ServiceDetail id={readyService} />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Activate' })).toBeEnabled());
  await userEvent.click(screen.getByRole('button', { name: 'Activate' }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Activate' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/activate'))).toBe(true));
});

test('a server refusal still names the gap and who owns it', async () => {
  server.use(
    http.post('*/api/v1/services/:id/activate', () =>
      HttpResponse.json(
        { code: 'not_ready', message: 'x', errors: ['pricing_not_effective:Finance'] },
        { status: 422 },
      ),
    ),
  );
  renderApp(<ServiceDetail id={readyService} />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Activate' })).toBeEnabled());
  await userEvent.click(screen.getByRole('button', { name: 'Activate' }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Activate' }));
  expect(await screen.findByText('This cannot go ahead yet')).toBeVisible();
  expect(screen.getByText(/Owned by Finance/)).toBeVisible();
});

test('retiring says approved work is untouched', async () => {
  server.use(
    http.get('*/api/v1/services/:id', ({ params }) =>
      HttpResponse.json({
        id: params.id,
        version: 1,
        created_at: '',
        updated_at: '',
        code: 'x',
        revision: 1,
        category: 'c',
        name_en: 'Tow',
        name_ar: 'س',
        description_en: 'd',
        description_ar: 'و',
        priority: 'either',
        methods: [],
        price_mode: 'fixed',
        workflow: 'w',
        intake: 'i',
        qc: 'q',
        pricing: 'p',
        active: true,
      }),
    ),
  );
  renderApp(<ServiceDetail id="s" />);
  await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Retire' }));
  expect(
    within(screen.getByRole('dialog')).getByText('New requests stop. Work already approved is not touched.'),
  ).toBeVisible();
});

test('the create form needs every required field before anything is sent', async () => {
  renderApp(<ServicesPage />);
  await userEvent.click(await screen.findByRole('button', { name: 'Create service' }));
  await userEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: 'Create service' }),
  );
  expect((await screen.findAllByText('This field is required.')).length).toBeGreaterThan(5);
  expect(sent).toEqual([]);
});
