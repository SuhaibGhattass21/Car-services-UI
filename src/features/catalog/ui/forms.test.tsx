import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { draftTemplate, publishedTemplate, resetTemplates } from '@/mocks/catalog';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { FormDetail } from './form-detail';
import { FormsList } from './forms-list';

vi.mock('next/navigation', () => import('@/mocks/navigation'));

const sent: { method: string; path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  resetTemplates();
  sent.length = 0;
  server.events.on('request:start', async ({ request }) => {
    if (request.method !== 'POST') return;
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

test('the list shows templates with their kind, revision and state', async () => {
  renderApp(<FormsList />);
  expect(await screen.findByRole('link', { name: 'Intake basic' })).toHaveAttribute(
    'href',
    `/settings/forms/${draftTemplate}`,
  );
  expect(within(screen.getByRole('table', { name: 'Templates' })).getByText('Workflow')).toBeVisible();
});

test('workflow rules show as a readable step list and bad rules are explained', async () => {
  renderApp(<FormsList />);
  await userEvent.click(await screen.findByRole('button', { name: 'Create template' }));
  const rules = await screen.findByLabelText(/Workflow rules/);
  await userEvent.clear(rules);
  await userEvent.click(rules);
  await userEvent.paste('{"steps":[{"code":"a"},{"code":"b","predecessors":["a"],"department":"Ops"}]}');
  const steps = within(screen.getAllByRole('list', { name: 'Steps' })[0]!);
  expect(steps.getByText(/after a/)).toBeVisible();
  expect(steps.getByText(/owned by Ops/)).toBeVisible();
  await userEvent.clear(rules);
  await userEvent.click(rules);
  await userEvent.paste('{"steps":[{"code":"b","predecessors":["zzz"]}]}');
  expect(await screen.findByText('A step names a predecessor that is not in the list.')).toBeVisible();
  expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create template' })).toBeDisabled();
});

test('a draft can be extended and published; a condition offers only earlier questions', async () => {
  renderApp(<FormDetail id={draftTemplate} />);
  expect(await screen.findByRole('button', { name: 'Publish' })).toBeVisible();
  const cond = screen.getByLabelText(/Show only when/);
  expect(
    within(cond)
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual(['Always shown', '1. q1', '2. q2']);
  await userEvent.type(screen.getByLabelText(/^Code/), 'q3');
  await userEvent.type(screen.getByLabelText(/English label/), 'Third');
  await userEvent.type(screen.getByLabelText(/Arabic label/), 'ثالث');
  await userEvent.selectOptions(cond, '1. q1');
  await userEvent.type(screen.getByLabelText(/^Value/), 'true');
  await userEvent.click(screen.getByRole('button', { name: 'Add a question' }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]!.body).toMatchObject({ position: 3, code: 'q3', condition: { op: 'eq', value: true } });
});

test('the preview is the real form and shows exactly what it would send', async () => {
  renderApp(<FormDetail id={draftTemplate} />);
  const preview = await screen.findByRole('heading', { name: 'Preview as staff see it' });
  const section = preview.closest('section')!;
  await userEvent.click(await within(section).findByRole('radio', { name: 'Yes' }));
  await userEvent.click(within(section).getByRole('button', { name: 'Show what would be sent' }));
  expect(await within(section).findByText(/"status": "answered"/)).toBeVisible();
  expect(within(section).getByText(/"value": true/)).toBeVisible();
  expect(sent).toEqual([]);
});

test('a published revision offers a new revision and never an edit', async () => {
  renderApp(<FormDetail id={publishedTemplate} />);
  expect(await screen.findByRole('button', { name: 'New revision' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Add a question' })).toBeNull();
  expect(screen.getByText('This revision is published and cannot be edited.')).toBeVisible();
});

test('a new revision copies the questions and re-points their conditions at the copies', async () => {
  renderApp(<FormDetail id={publishedTemplate} />);
  await userEvent.click(await screen.findByRole('button', { name: 'New revision' }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'New revision' }));
  await waitFor(() => expect(sent).toHaveLength(3));
  expect(sent[0]!.body).toMatchObject({ code: 'roadside', revision: 4 });
  const [first, second] = [
    sent[1]!.body as { condition?: { question: string } },
    sent[2]!.body as { condition: { question: string } },
  ];
  expect(first.condition).toBeUndefined();
  expect(second.condition.question).not.toBe('00000000-0000-4000-8000-000000008103');
  expect(second.condition.question).toMatch(/^00000000-0000-4000-8000-0000000095/);
});
