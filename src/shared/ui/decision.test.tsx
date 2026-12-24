import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useState } from 'react';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { api, unwrap } from '@/shared/api/client';
import { ifMatch, useCommand } from '@/shared/api/use-command';
import { Decision } from './decision';
import { Votes } from './votes';

const id = '7a1f0e5c-0000-4000-8000-000000000001';

function Harness() {
  const [open, setOpen] = useState(false);
  const decline = useCommand(
    (body: { decision: 'decline'; reason: string }, headers) =>
      unwrap(
        api.POST('/requests/{id}/decide', {
          params: { path: { id }, header: { ...headers, ...ifMatch(3) } },
          body,
        }),
      ),
    { refresh: [['requests']] },
  );
  return (
    <>
      <button onClick={() => setOpen(true)}>Open decision</button>
      <Decision
        open={open}
        onOpenChange={setOpen}
        title="Decline this request?"
        facts={[
          { label: 'Vehicle', value: 'Kia Sportage' },
          { label: 'Version', value: '3' },
        ]}
        confirm="Decline request"
        danger
        reason={{ label: 'Reason', required: true }}
        command={decline}
        input={(reason) => ({ decision: 'decline' as const, reason })}
        changes={[{ label: 'State', before: 'Submitted', now: 'In review' }]}
      />
    </>
  );
}

const answer = (status: number, body: object) => {
  const sent: unknown[] = [];
  server.use(
    http.post('*/api/v1/requests/:id/decide', async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ code: 'x', message: 'RAW SERVER TEXT', ...body }, { status });
    }),
  );
  return sent;
};

async function open() {
  await userEvent.click(screen.getByRole('button', { name: 'Open decision' }));
  await userEvent.type(screen.getByLabelText(/Reason/), 'No team today');
}
const confirm = () => userEvent.click(screen.getByRole('button', { name: 'Decline request' }));

test('it states the facts and will not send without the required reason', async () => {
  renderApp(<Harness />);
  await userEvent.click(screen.getByRole('button', { name: 'Open decision' }));
  expect(screen.getByText('Kia Sportage')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Decline request' })).toBeDisabled();
});

test('after a 412 the draft is still there, nothing is sent twice, and a fresh review is asked for', async () => {
  const sent = answer(412, { code: 'stale', current_version: 4 });
  renderApp(<Harness />);
  await open();
  await confirm();
  expect(await screen.findByText('This record changed while you were reviewing it')).toBeVisible();
  expect(screen.getByLabelText(/Reason/)).toHaveValue('No team today');
  expect(screen.getByText('In review')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Decline request' })).toBeDisabled();
  expect(screen.queryByText(/RAW SERVER TEXT/)).toBeNull();
  expect(sent).toHaveLength(1);
  await userEvent.click(screen.getByRole('checkbox', { name: /I reviewed/ }));
  expect(screen.getByRole('button', { name: 'Decline request' })).toBeEnabled();
  expect(sent).toHaveLength(1);
});

test('Escape closes and focus goes back to the opener', async () => {
  renderApp(<Harness />);
  await userEvent.click(screen.getByRole('button', { name: 'Open decision' }));
  expect(screen.getByRole('dialog', { name: 'Decline this request?' })).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(screen.getByRole('button', { name: 'Open decision' })).toHaveFocus());
});

test('a 422 lists every blocker with the department that owns it', async () => {
  answer(422, { errors: ['deposit_unpaid:Finance', 'no_team:Dispatch'] });
  renderApp(<Harness />);
  await open();
  await confirm();
  expect(await screen.findByText('This cannot go ahead yet')).toBeVisible();
  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(2);
  expect(items[0]).toHaveTextContent('Owned by Finance');
  expect(items[1]).toHaveTextContent('Owned by Dispatch');
  expect(screen.getByLabelText(/Reason/)).toHaveValue('No team today');
});

test('a 409 explains and keeps the dialog open with the draft', async () => {
  answer(409, { code: 'conflict' });
  renderApp(<Harness />);
  await open();
  await confirm();
  expect(await screen.findByText('Someone else acted on this first')).toBeVisible();
  expect(screen.getByLabelText(/Reason/)).toHaveValue('No team today');
});

test('success closes the dialog', async () => {
  answer(200, { id, version: 4, correlation: id });
  server.use(
    http.post('*/api/v1/requests/:id/decide', () => HttpResponse.json({ id, version: 4, correlation: id })),
  );
  renderApp(<Harness />);
  await open();
  await confirm();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('two seats, each empty, approved or rejected, in words as well as colour', () => {
  renderApp(<Votes manager={{ vote: 'approved', by: 'Mona' }} superAdmin={{ vote: 'empty' }} />);
  expect(screen.getByText('Manager')).toBeVisible();
  expect(screen.getByText('Approved')).toBeVisible();
  expect(screen.getByText('Waiting')).toBeVisible();
  expect(screen.getByText('Mona')).toBeVisible();
});
