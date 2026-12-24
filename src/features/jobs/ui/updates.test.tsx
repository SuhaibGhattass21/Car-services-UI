import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/mocks/render';
import { server } from '@/mocks/server';
import { SessionProvider } from '@/shared/session';
import { Updates } from './updates';

const app = () =>
  renderApp(
    <SessionProvider session={{ actor_id: 'a', roles: ['Ops'], permissions: [], expires_at: '' }}>
      <Updates job="00000000-0000-4000-8000-000000020001" jobRef="JOB-2026-000101" />
    </SessionProvider>,
  );
const sent: { path: string; body: Record<string, unknown> | null }[] = [];
beforeEach(() => {
  sent.length = 0;
  server.events.on('request:start', async ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/milestones'))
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

async function write(code = 'arrived', ar = 'وصل الفريق', en = 'The team arrived') {
  await userEvent.clear(screen.getByLabelText(/^Milestone/));
  await userEvent.type(screen.getByLabelText(/^Milestone/), code);
  await userEvent.clear(screen.getByLabelText(/Message in Arabic/));
  if (ar) await userEvent.type(screen.getByLabelText(/Message in Arabic/), ar);
  await userEvent.clear(screen.getByLabelText(/Message in English/));
  if (en) await userEvent.type(screen.getByLabelText(/Message in English/), en);
}

test('the standing line says internal changes are never sent by themselves', async () => {
  app();
  expect(await screen.findByText(/never sent to the customer by themselves/)).toBeVisible();
});

test('both languages are required', async () => {
  app();
  await write('arrived', '', 'The team arrived');
  await userEvent.click(screen.getByRole('button', { name: 'Publish to the customer' }));
  expect(await screen.findByText('Write the message in both languages.')).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(sent).toEqual([]);
});

test('the preview shows the message in both languages as the customer will read it', async () => {
  app();
  await write();
  const preview = screen.getByRole('heading', { name: 'What the customer will see' }).closest('section')!;
  const arabic = within(preview).getByText('وصل الفريق').closest('div')!;
  expect(arabic).toHaveAttribute('dir', 'rtl');
  expect(within(preview).getByText('The team arrived').closest('div')).toHaveAttribute('dir', 'ltr');
});

test('publishing sends both messages and shows the receipt only, with no history', async () => {
  app();
  await write();
  await userEvent.click(screen.getByRole('button', { name: 'Publish to the customer' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/cannot be taken back/)).toBeVisible();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Publish to the customer' }));
  expect(await screen.findByText('Update published', { selector: 'p' })).toBeVisible();
  expect(sent[0]!.body).toEqual({
    code: 'arrived',
    message_ar: 'وصل الفريق',
    message_en: 'The team arrived',
  });
  expect(screen.getByText(/Staff cannot read past updates here/)).toBeVisible();
  expect(screen.queryByRole('list')).toBeNull();
});

test('publishing the same update twice in a row asks first', async () => {
  app();
  await write();
  await userEvent.click(screen.getByRole('button', { name: 'Publish to the customer' }));
  await userEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: 'Publish to the customer' }),
  );
  await userEvent.click(await screen.findByRole('button', { name: 'Write another update' }));
  await write();
  await userEvent.click(screen.getByRole('button', { name: 'Publish to the customer' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(/already published this same update/)).toBeVisible();
  const confirm = within(dialog).getByRole('button', { name: 'Publish to the customer' });
  expect(confirm).toBeDisabled();
  await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Yes, send it again' }));
  expect(confirm).toBeEnabled();
  await userEvent.click(confirm);
  await waitFor(() => expect(sent).toHaveLength(2));
});

test('a different update is not questioned', async () => {
  app();
  await write();
  await userEvent.click(screen.getByRole('button', { name: 'Publish to the customer' }));
  await userEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: 'Publish to the customer' }),
  );
  await userEvent.click(await screen.findByRole('button', { name: 'Write another update' }));
  await write('repair_started', 'بدأ الإصلاح', 'The repair started');
  await userEvent.click(screen.getByRole('button', { name: 'Publish to the customer' }));
  expect(within(await screen.findByRole('dialog')).queryByText(/already published/)).toBeNull();
});

test(
  'a picked file is listed by name in the preview before anything is published',
  { timeout: 15000 },
  async () => {
    app();
    await write();
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent
      .setup({ applyAccept: false })
      .upload(input, new File([new Uint8Array(4)], 'brakes.jpg', { type: 'image/jpeg' }));
    const preview = screen.getByRole('heading', { name: 'What the customer will see' }).closest('section')!;
    expect((await within(preview).findAllByText('Attached: brakes.jpg', {}, { timeout: 8000 })).length).toBe(
      2,
    );
    expect(sent).toEqual([]);
  },
);
