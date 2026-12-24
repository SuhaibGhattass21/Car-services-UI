import { useQueryClient } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useEffect, useState } from 'react';
import { server } from '@/mocks/server';
import { accessCount, resetFiles } from '@/mocks/files';
import { renderApp } from '@/mocks/render';
import { EvidenceGrid } from './evidence-grid';
import { EvidencePicker } from './evidence-picker';

beforeEach(resetFiles);

function Form({
  onBusy,
  accept,
  maxBytes,
}: {
  onBusy?: (b: boolean) => void;
  accept?: string;
  maxBytes?: number;
}) {
  const [ids, setIds] = useState<string[]>([]);
  return (
    <>
      <EvidencePicker
        label="Photos"
        purpose="intake"
        value={ids}
        onChange={setIds}
        onBusyChange={onBusy}
        pollEvery={10}
        accept={accept}
        maxBytes={maxBytes}
      />
      <output data-testid="ids">{ids.length}</output>
    </>
  );
}
const file = (name: string, type: string, size = 4) => new File([new Uint8Array(size)], name, { type });
const choose = (...files: File[]) =>
  userEvent
    .setup({ applyAccept: false })
    .upload(document.querySelector<HTMLInputElement>('input[type=file]')!, files);

test('a clean file is hashed, sent, checked and added; the form is busy until then', async () => {
  const busy: boolean[] = [];
  renderApp(<Form onBusy={(b) => busy.push(b)} />);
  await choose(file('front.jpg', 'image/jpeg'));
  expect(await screen.findByText(/Checking front.jpg|Uploading front.jpg|Preparing front.jpg/)).toBeVisible();
  expect(await screen.findByText('front.jpg is ready')).toBeVisible();
  expect(screen.getByTestId('ids')).toHaveTextContent('1');
  expect(busy).toContain(true);
  await waitFor(() => expect(busy.at(-1)).toBe(false));
});

test('a rejected file says so, is not added, and frees the form', async () => {
  const busy: boolean[] = [];
  renderApp(<Form onBusy={(b) => busy.push(b)} />);
  await choose(file('tool.exe', 'application/x-msdownload'));
  expect(await screen.findByText(/tool.exe was turned down by the safety check/)).toBeVisible();
  expect(screen.getByTestId('ids')).toHaveTextContent('0');
  await waitFor(() => expect(busy.at(-1)).toBe(false));
  await userEvent.click(screen.getByRole('button', { name: 'Remove tool.exe' }));
  expect(screen.queryByText(/tool.exe/)).toBeNull();
});

test('a file over the policy size or of another type is refused before anything is sent', async () => {
  renderApp(<Form accept="image/*" maxBytes={1_048_576} />);
  await choose(file('big.jpg', 'image/jpeg', 2_000_000), file('note.pdf', 'application/pdf'));
  expect(await screen.findByText('big.jpg is larger than 1 MB.')).toBeVisible();
  expect(screen.getByText('note.pdf is not a type accepted here.')).toBeVisible();
  expect(screen.getByTestId('ids')).toHaveTextContent('0');
});

test('a file can be cancelled while it is being checked', async () => {
  server.use(
    http.get('*/api/v1/files/:id/status', ({ params }) =>
      HttpResponse.json({ id: params.id, state: 'quarantined' }),
    ),
  );
  const busy: boolean[] = [];
  renderApp(<Form onBusy={(b) => busy.push(b)} />);
  await choose(file('slow.jpg', 'image/jpeg'));
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel slow.jpg' }));
  expect(screen.queryByText(/slow.jpg/)).toBeNull();
  await waitFor(() => expect(busy.at(-1)).toBe(false));
  expect(screen.getByTestId('ids')).toHaveTextContent('0');
});

test('an expired link is asked for again, once', async () => {
  renderApp(<EvidenceGrid items={[{ id: 'a1', mediaType: 'image/jpeg', label: 'Front bumper' }]} />);
  const image = await screen.findByRole('img', { name: 'Front bumper' });
  expect(accessCount()).toBe(1);
  fireEvent.error(image);
  await waitFor(() => expect(accessCount()).toBe(2));
  fireEvent.error(await screen.findByRole('img', { name: 'Front bumper' }));
  await new Promise((r) => setTimeout(r, 100));
  expect(accessCount()).toBe(2);
});

const spy: { client?: ReturnType<typeof useQueryClient> } = {};
function Spy() {
  const client = useQueryClient();
  useEffect(() => {
    spy.client = client;
  });
  return null;
}

test('no access link stays in the cache after the viewer closes', async () => {
  renderApp(
    <>
      <Spy />
      <EvidenceGrid items={[{ id: 'v1', mediaType: 'video/mp4', label: 'Engine sound' }]} />
    </>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Open Engine sound' }));
  await waitFor(() => expect(accessCount()).toBe(1));
  expect(spy.client!.getQueryCache().findAll({ queryKey: ['files'] })).toHaveLength(1);
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(spy.client!.getQueryCache().findAll({ queryKey: ['files'] })).toHaveLength(0));
});
