import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { diagIds, diagWork } from '@/mocks/technical';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { DiagnosisPage } from './diagnosis';

const app = (work: string, roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <DiagnosisPage work={work} />
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
const gets: string[] = [];
beforeEach(() => {
  sent.length = 0;
  gets.length = 0;
  server.events.on('request:start', async ({ request }) => {
    const path = new URL(request.url).pathname;
    if (request.method === 'GET') gets.push(path);
    else
      sent.push({
        path,
        body: await request
          .clone()
          .json()
          .catch(() => null),
      });
  });
});
afterEach(() => server.events.removeAllListeners());

test('a returned diagnosis keeps its first version beside the revision', async () => {
  app(diagWork.returned, ['Workshop']);
  const list = await screen.findByRole('region', { name: 'Versions' });
  const versions = within(list)
    .getAllByRole('listitem')
    .filter((li) => li.querySelector('h3'));
  expect(versions).toHaveLength(2);
  expect(versions[0]).toHaveTextContent('Version 1');
  expect(versions[0]).toHaveTextContent('Returned');
  expect(versions[0]).toHaveTextContent('Pads worn to the metal');
  expect(versions[1]).toHaveTextContent('Version 2');
  expect(versions[1]).toHaveTextContent('Pads and discs worn');
});

test('the author of a returned version is offered a revision that needs a reason', async () => {
  app(diagWork.returned, ['Workshop']);
  await userEvent.click(await screen.findByRole('button', { name: 'Revise' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/returned version is kept as it was/)).toBeVisible();
  const confirm = within(dialog).getByRole('button', { name: 'Revise' });
  expect(confirm).toBeDisabled();
  await userEvent.type(
    within(dialog).getByLabelText(/^Diagnosis form/),
    '00000000-0000-4000-8000-000000026001',
  );
  await userEvent.type(within(dialog).getByLabelText(/^Labour/), '500');
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Added the discs');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/revise'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/revise'))!.body).toMatchObject({
    labor: 50000,
    reason: 'Added the discs',
  });
});

test('Operations reads the technical review only: no labour cost, no cost operation, no full record', async () => {
  app(diagWork.submitted, ['Ops']);
  await userEvent.type(await screen.findByLabelText(/^Diagnosis/), diagIds.submitted);
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  expect(await screen.findByText('Pads worn to the metal')).toBeVisible();
  expect(screen.getByText(/Labour cost is not shown to Operations/)).toBeVisible();
  expect(screen.queryByText('Labour')).toBeNull();
  expect(screen.queryByText(/450\.00/)).toBeNull();
  expect(gets.some((g) => g.endsWith('/cost'))).toBe(false);
  expect(gets.some((g) => /\/diagnoses\/[^/]+$/.test(g))).toBe(false);
  expect(gets.some((g) => g.endsWith('/technical-review'))).toBe(true);
});

test('Operations validates, returns or refers a submitted diagnosis; return needs a reason', async () => {
  app(diagWork.submitted, ['Ops']);
  await userEvent.type(await screen.findByLabelText(/^Diagnosis/), diagIds.submitted);
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Decide on this diagnosis' }));
  const dialog = await screen.findByRole('dialog');
  await userEvent.selectOptions(within(dialog).getByLabelText(/^Decision/), 'return');
  const confirm = within(dialog).getByRole('button', { name: 'Return for correction' });
  expect(confirm).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Photos missing');
  await userEvent.click(confirm);
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/decide'))).toBe(true));
  expect(sent.find((s) => s.path.endsWith('/decide'))!.body).toEqual({
    decision: 'return',
    reason: 'Photos missing',
  });
});

test('Technical submits a draft; the findings are then frozen', async () => {
  server.use(
    http.get('*/api/v1/diagnoses', () =>
      HttpResponse.json({
        items: [
          {
            id: diagIds.revision,
            version: 1,
            created_at: '2026-12-21T09:00:00Z',
            updated_at: '',
            work: diagWork.fresh,
            author: 'a',
            form: 'f',
            symptoms: 's',
            findings: 'f',
            components: [],
            proposed: 'p',
            labor: 1000,
            severity: 'low',
            eta: '2026-12-22T12:00:00Z',
            state: 'draft',
          },
        ],
        next_cursor: null,
      }),
    ),
  );
  app(diagWork.fresh, ['Technical']);
  await userEvent.click(await screen.findByRole('button', { name: 'Submit for validation' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/freezes the findings/)).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Submit for validation' }));
  await waitFor(() => expect(sent.some((s) => s.path.endsWith('/submit'))).toBe(true));
});

test('writing a diagnosis needs every required field', async () => {
  server.use(http.get('*/api/v1/diagnoses', () => HttpResponse.json({ items: [], next_cursor: null })));
  app(diagWork.fresh, ['Technical']);
  await userEvent.click(await screen.findByRole('button', { name: 'Write the diagnosis' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByRole('button', { name: 'Write the diagnosis' })).toBeDisabled();
});

test('the answers of the form open on request, and never for a role that may not read them', async () => {
  const first = app(diagWork.submitted, ['Technical']);
  const open = await screen.findByText('Show the answers of the form');
  expect(gets.some((g) => g.includes('/submissions/'))).toBe(false);
  await userEvent.click(open);
  expect(await screen.findByText('Brakes hold under load')).toBeVisible();
  first.unmount();
  app(diagWork.submitted, ['Workshop']);
  await screen.findByText('Pads worn to the metal');
  expect(screen.queryByText('Show the answers of the form')).toBeNull();
});

test('the form is answered inside the diagnosis and the saved answers are attached', async () => {
  const sheet = '00000000-0000-4000-8000-000000031001';
  server.use(
    http.get('*/api/v1/templates', () =>
      HttpResponse.json({
        items: [{ id: sheet, version: 1, kind: 'diagnosis', code: 'd', revision: 1, rules: {}, state: 'published' }],
        next_cursor: null,
      }),
    ),
  ); // prettier-ignore
  app(diagWork.fresh, ['Technical']);
  await userEvent.click(await screen.findByRole('button', { name: 'Write the diagnosis' }));
  const dialog = await screen.findByRole('dialog');
  for (const yes of await within(dialog).findAllByRole('radio', { name: 'Yes' })) await userEvent.click(yes);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save the answers' }));
  expect(await within(dialog).findByText(/answers saved/)).toBeVisible();
  expect(sent.find((s) => s.path.endsWith('/forms'))!.body).toMatchObject({
    template: sheet,
    work: diagWork.fresh,
    answers: expect.arrayContaining([expect.objectContaining({ value: { value: true } })]),
  });
});
