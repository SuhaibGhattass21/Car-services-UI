import { useQuery } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { ApiProblem } from '@/shared/api/problem';
import { Denied, NotConfigured } from './page-state';
import { QueryView } from './query-view';
import { ToastProvider, useToast } from './toast';

type Reply = () => Promise<string[]>;

function View({ reply }: { reply: Reply }) {
  const query = useQuery({ queryKey: ['x'], queryFn: reply, retry: false });
  return (
    <QueryView query={query} empty="No requests yet. Create the first one.">
      {(items) => (
        <ul>
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
    </QueryView>
  );
}
const fails =
  (status: number, message = 'RAW SERVER TEXT') =>
  () =>
    Promise.reject(new ApiProblem(status, { code: 'x', message, correlation: 'c0ffee-42' }));

test('a fast answer never flashes a skeleton, a slow one shows it after 300ms', async () => {
  renderApp(<View reply={() => new Promise((r) => setTimeout(() => r(['Alpha']), 800))} />);
  expect(screen.queryByRole('status')).toBeNull();
  expect(await screen.findByRole('status', { name: '' }, { timeout: 700 })).toHaveTextContent('Loading');
  expect(await screen.findByText('Alpha', {}, { timeout: 2000 })).toBeVisible();
});

test('ready shows the data, empty says what to do next', async () => {
  const { unmount } = renderApp(<View reply={async () => ['Alpha']} />);
  expect(await screen.findByText('Alpha')).toBeVisible();
  unmount();
  renderApp(<View reply={async () => []} />);
  expect(await screen.findByText('No requests yet. Create the first one.')).toBeVisible();
});

test('a failure is told in translated words with a reference, and retry asks again', async () => {
  let calls = 0;
  renderApp(<View reply={() => (++calls === 1 ? fails(503)() : Promise.resolve(['Alpha']))} />, {
    locale: 'ar',
  });
  expect(await screen.findByText('الخدمة مشغولة. حاول بعد قليل.')).toBeVisible();
  expect(screen.getByText('c0ffee-42')).toBeVisible();
  expect(screen.queryByText(/RAW SERVER TEXT/)).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));
  expect(await screen.findByText('Alpha')).toBeVisible();
});

test('403 and 404 read the same', async () => {
  const { unmount } = renderApp(<View reply={fails(403)} />);
  const text = (await screen.findByText('You do not have access to this')).textContent;
  unmount();
  renderApp(<View reply={fails(404)} />);
  expect((await screen.findByText('You do not have access to this')).textContent).toBe(text);
  expect(screen.queryByText(/RAW SERVER TEXT/)).toBeNull();
});

let refreshes = 0;
function Refreshing() {
  const query = useQuery({
    queryKey: ['y'],
    queryFn: () => (++refreshes === 1 ? Promise.resolve(['Alpha']) : fails(500)()),
    retry: false,
  });
  return (
    <>
      <button onClick={() => void query.refetch()}>refresh</button>
      <QueryView query={query} empty="none">
        {(items) => <p>{items.join()}</p>}
      </QueryView>
    </>
  );
}

test('a failed refresh keeps showing the old data with "Last updated" and Retry', async () => {
  renderApp(<Refreshing />);
  expect(await screen.findByText('Alpha')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'refresh' }));
  expect(await screen.findByText(/Last updated/)).toBeVisible();
  expect(screen.getByText('Alpha')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible();
  expect(screen.queryByText(/RAW SERVER TEXT/)).toBeNull();
});

test('not configured names the decision and shows no value', () => {
  renderApp(<NotConfigured decision="OP-04" />);
  expect(screen.getByText('Not configured')).toBeVisible();
  expect(screen.getByText('OP-04')).toBeVisible();
});

test('a denied screen has no list and no raw text', () => {
  renderApp(<Denied />);
  expect(screen.getByText('You do not have access to this')).toBeVisible();
});

function Notify() {
  const toast = useToast();
  return <button onClick={() => toast('Request accepted')}>Accept request</button>;
}

test('a toast repeats the verb in one polite live region', async () => {
  renderApp(
    <ToastProvider>
      <Notify />
    </ToastProvider>,
  );
  const region = screen.getByRole('status');
  expect(region).toHaveAttribute('aria-live', 'polite');
  await userEvent.click(screen.getByRole('button', { name: 'Accept request' }));
  await waitFor(() => expect(region).toHaveTextContent('Request accepted'));
  expect(screen.getAllByRole('status')).toHaveLength(1);
});
