import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { RecordPicker } from './record-picker';

const seen: string[] = [];
beforeEach(() => {
  seen.length = 0;
  server.events.on('request:start', ({ request }) => void seen.push(new URL(request.url).pathname));
});
afterEach(() => server.events.removeAllListeners());

function Pick() {
  const [v, set] = useState('');
  return (
    <>
      <RecordPicker kind="job" value={v} onChange={set} />
      <output data-testid="v">{v}</output>
    </>
  );
}
const app = (roles: string[]) =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles, permissions: [], expires_at: '' }}>
      <Pick />
    </SessionProvider>,
  );

test('a record is found by its number, not by an id', async () => {
  app(['Ops']);
  await userEvent.click(await screen.findByRole('combobox'));
  const option = (await screen.findAllByRole('option', { name: /JOB-/ }))[0]!;
  await userEvent.click(option);
  expect(screen.getByTestId('v').textContent).toMatch(/^[0-9a-f-]{36}$/);
});

test('a role that may not browse never asks for the list and can still paste a number', async () => {
  app(['Proc']);
  await userEvent.type(screen.getByRole('combobox'), '00000000-0000-4000-8000-000000020001');
  expect(screen.getByTestId('v')).toHaveTextContent('00000000-0000-4000-8000-000000020001');
  expect(seen.some((p) => p.endsWith('/jobs'))).toBe(false);
});
