import { useQuery, useQueryClient } from '@tanstack/react-query';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { currentUrl, setUrl } from '@/mocks/navigation';
import { renderApp } from '@/mocks/render';
import type { Page } from '@/shared/api/types';
import { type FilterDef, Queue, useQueueState } from './queue';

vi.mock('next/navigation', () => import('@/mocks/navigation'));

interface Row {
  id: string;
  ref: string;
  state: string;
}
const row = (n: number, state = 'submitted'): Row => ({ id: `r${n}`, ref: `REQ-${n}`, state });
let all: Row[] = [];
const defs: FilterDef[] = [
  {
    key: 'state',
    label: 'State',
    options: [
      { value: 'submitted', label: 'Submitted' },
      { value: 'accepted', label: 'Accepted' },
    ],
  },
];
const source = (filters: Record<string, string>, cursor?: string): Page<Row> => {
  const list = all.filter((r) => !filters.state || r.state === filters.state);
  const start = cursor ? Number(cursor) : 0;
  return {
    items: list.slice(start, start + 2),
    next_cursor: start + 2 < list.length ? String(start + 2) : null,
  };
};

function Screen() {
  const state = useQueueState(defs);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['rows', state.key],
    queryFn: () => source(state.filters, state.cursor),
  });
  return (
    <>
      <button onClick={() => void client.refetchQueries({ queryKey: ['rows'] })}>poll</button>
      <Queue
        query={query}
        state={state}
        label="Requests"
        empty="Nothing here"
        rowHref={(r) => `/requests/${r.id}`}
        columns={[
          { id: 'ref', header: 'Reference', cell: (r) => r.ref },
          { id: 'state', header: 'State', cell: (r) => r.state, priority: 'low' },
        ]}
      />
    </>
  );
}

beforeEach(() => {
  all = [1, 2, 3, 4, 5].map((n) => row(n));
  all.push(row(6, 'accepted'));
  setUrl('/queue');
});
const refs = () =>
  within(screen.getByRole('table'))
    .getAllByRole('link')
    .map((a) => a.textContent);

test('filters round-trip through the URL and survive a refresh', async () => {
  const { unmount } = renderApp(<Screen />);
  await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'State' }), 'accepted');
  expect(currentUrl()).toBe('/queue?state=accepted');
  expect(await screen.findByText('REQ-6')).toBeVisible();
  unmount();
  renderApp(<Screen />); // a refresh: the same URL, a new page
  await screen.findByText('REQ-6');
  expect(await screen.findByRole('combobox', { name: 'State' })).toHaveValue('accepted');
  expect(refs()).toEqual(['REQ-6']);
});

test('paging goes next and back by cursor, and a filter change drops the cursor', async () => {
  renderApp(<Screen />);
  expect(await screen.findByText('REQ-1')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(currentUrl()).toContain('cursor=2');
  expect(await screen.findByText('REQ-3')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(currentUrl()).toContain('cursor=4');
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(currentUrl()).toContain('cursor=2');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'State' }), 'submitted');
  expect(currentUrl()).toBe('/queue?state=submitted');
  expect(await screen.findByText('REQ-1')).toBeVisible();
});

test('new rows wait behind the bar and never move the rows on screen', async () => {
  renderApp(<Screen />);
  await screen.findByText('REQ-1');
  all = [row(8), row(7), ...all];
  await act(async () => void (await userEvent.click(screen.getByRole('button', { name: 'poll' }))));
  expect(await screen.findByText('2 new rows')).toBeVisible();
  expect(refs()).toEqual(['REQ-1', 'REQ-2']);
  await userEvent.click(screen.getByRole('button', { name: 'Show' }));
  expect(refs()).toEqual(['REQ-8', 'REQ-7']);
  expect(screen.getAllByText('New')).toHaveLength(2);
  await userEvent.hover(screen.getByRole('link', { name: 'REQ-8' }));
  expect(screen.getAllByText('New')).toHaveLength(1);
});

for (const locale of ['en', 'ar'] as const)
  test(`arrows move, Enter opens and / goes to the filters (${locale})`, async () => {
    const user = userEvent.setup();
    renderApp(<Screen />, { locale });
    await screen.findByText('REQ-1');
    const opened: string[] = [];
    document.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest('a');
      if (a) {
        e.preventDefault();
        opened.push(a.getAttribute('href')!);
      }
    });
    screen.getByRole('link', { name: 'REQ-1' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('link', { name: 'REQ-2' })).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('link', { name: 'REQ-1' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(opened).toEqual(['/requests/r2']);
    await user.keyboard('/');
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveFocus();
  });

test('the empty state shows when nothing matches', async () => {
  all = [];
  renderApp(<Screen />);
  expect(await screen.findByText('Nothing here')).toBeVisible();
});
