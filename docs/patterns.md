# Patterns

Copy these shapes. Example: declining a request, feature `intake`. Pieces marked (1.x) exist once that task is done.

## 1 Data: `features/intake/api.ts`

```ts
import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { poll } from '@/shared/api/polling';
import type { RecordOf } from '@/shared/api/types';
import { ifMatch, useCommand } from '@/shared/api/use-command';

export type Request = RecordOf<'request'>;
export interface RequestFilters { state?: Request['state']; cursor?: string }

export const requestKeys = {
  all: ['requests'] as const,
  list: (f: RequestFilters) => ['requests', 'list', f] as const,
  one: (id: string) => ['requests', id] as const,
};

export const requestsQuery = (query: RequestFilters) =>
  queryOptions({
    queryKey: requestKeys.list(query),
    queryFn: ({ signal }) => unwrap(api.GET('/requests', { params: { query }, signal })),
    refetchInterval: poll.queue,
  });

export const useDecide = (request: Pick<Request, 'id' | 'version'>) =>
  useCommand(
    (body: { decision: 'accept' | 'decline'; reason?: string }, headers) =>
      unwrap(
        api.POST('/requests/{id}/decide', {
          params: { path: { id: request.id }, header: { ...headers, ...ifMatch(request.version) } },
          body,
        }),
      ),
    { refresh: [requestKeys.all] },
  );
```

- The first key is the record's plural. Another feature refreshes it by that word: `refresh: [['requests'], ['jobs']]`.
- A command without input takes `(_: void, headers)` and is called as `mutate()`.
- `poll.live` for the map, `poll.queue` for lists, `poll.record` for one record.

## 2 Decisions: `features/intake/rules.ts`

```ts
import { canMove } from '@/domain/states';
import type { Request } from './api';

export const canDecline = (r: Pick<Request, 'state'>) => canMove('request', r.state, 'declined');
```

Pure functions only. If there is nothing to decide, there is no file.

## 3 Screen: `features/intake/ui/request-queue.tsx`

```tsx
'use client';

export function RequestQueue() {
  const t = useTranslations('intake');
  const [filters, setFilters] = useFilters(requestFilters); // (1.6) filters live in the URL
  const requests = useQuery(requestsQuery(filters));
  return (
    <QueryView query={requests} empty={t('queue.empty')}> {/* (1.4) */}
      {(page) => <Queue page={page} columns={columns} rowHref={(r) => `/requests/${r.id}`} />} {/* (1.6) */}
    </QueryView>
  );
}
```

## 4 Form with a command

```tsx
const schema = z.object({ reason: z.string().trim().min(1) });

export function DeclineForm({ request }: { request: Pick<Request, 'id' | 'version'> }) {
  const t = useTranslations('intake');
  const decide = useDecide(request);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } }); // useZodForm after 1.3
  return (
    <form onSubmit={form.handleSubmit(({ reason }) => decide.mutate({ decision: 'decline', reason }))}>
      <Field label={t('decline.reason')} error={form.formState.errors.reason}> {/* (1.3) */}
        <TextArea {...form.register('reason')} />
      </Field>
      <Button type="submit" variant="danger" busy={decide.isPending}>{t('decline.submit')}</Button>
    </form>
  );
}
```

Consequential actions go inside `<Decision>` (1.5), which shows the facts and handles 409, 412 and 422. Do not write that handling again.

## 5 Route: `app/(portal)/requests/[id]/page.tsx`

```tsx
export default async function RequestPage({ params }: PageProps<'/requests/[id]'>) {
  const { id } = await params;
  return (
    <>
      <RequestRecord id={id} />     {/* features/intake */}
      <DepositPanel requestId={id} /> {/* features/billing */}
    </>
  );
}
```

This is the only place two features meet. A new route also gets a line in `app/nav.ts` (2.4) and in `tests/e2e/pages.spec.ts`.

## 6 Words: `messages/en/intake.json` and `messages/ar/intake.json`

Same keys in both, added to both objects in `messages/index.ts`. Every value is a string, never a list: the build prepares the messages ahead of time (`next.config.ts`), so `t.raw` does not work. Numbered steps use the keys `"1"`, `"2"`, `"3"`. Numbers and plurals through ICU: `"{count, plural, one {# request} other {# requests}}"`. Arabic needs `zero one two few many other`. States and API errors already have words: use `StatusBadge` and `problemText`.

## 7 Mock: `mocks/intake.ts`

```ts
export const request = (over: Partial<Request> = {}): Request => ({ id: '…', version: 1, /* every required field */ ...over });

export const intake = [
  http.get('*/api/v1/requests', ({ request: call }) => {
    const state = new URL(call.url).searchParams.get('state');
    return HttpResponse.json({ items: [request()].filter((r) => !state || r.state === state), next_cursor: null });
  }),
  http.post('*/api/v1/requests/:id/decide', ({ params }) =>
    HttpResponse.json({ id: params.id, version: 2, state: 'declined', correlation: params.id })),
];
```

Spread it into `mocks/handlers.ts`. Invent neutral data: no real names, phones or prices that look like policy.

## 8 Component test: beside the component

```tsx
test('a stale request is not sent again and the reason is kept', async () => {
  const sent: unknown[] = [];
  server.use(
    http.post('*/api/v1/requests/:id/decide', async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ code: 'stale_version', message: '' }, { status: 412 });
    }),
  );
  renderApp(<DeclineForm request={request} />); // { locale: 'ar' } for Arabic
  await userEvent.type(screen.getByLabelText('Reason'), 'No team today');
  await userEvent.click(screen.getByRole('button', { name: 'Decline request' }));
  await waitFor(() => expect(screen.getByRole('alert')).toBeVisible());
  expect(sent).toEqual([{ decision: 'decline', reason: 'No team today' }]);
  expect(screen.getByLabelText('Reason')).toHaveValue('No team today');
});
```

`server` from `@/mocks/server`, `renderApp` from `@/mocks/render`. `test`, `expect` and `vi` are global.

## 9 Browser test: `tests/e2e/<flow>.spec.ts`

```ts
test('operations declines a request', async ({ page, baseURL }) => {
  await setLook(page, baseURL!, { locale: 'ar', theme: 'dark' });
  await asRole(page, baseURL!, 'Ops');
  await page.goto('/requests');
  …
});
```

Use a flow test only for what crosses screens. Looks and accessibility are covered by `pages.spec.ts`.

## 10 Pieces every page uses

```tsx
<div className="grid gap-6">
  <PageTitle>{t('title')}</PageTitle>            {/* adds the icon, the sentence and the "?" from messages/*/guide.json */}
  <Adding label={t('add')}>                      {/* the form of a new record, in a panel beside the list; it asks before typed work is lost */}
    {(close) => <ExpenseForm onDone={close} />}
  </Adding>
  <Named id={job.vehicle} detail />              {/* picture, name and link for any id; one call for a whole page */}
  <Word code={part.condition} />                 {/* useWord() gives the same word as text; words in codes.json */}
  <RecordPicker kind="job" value={v} onChange={setV} />
</div>
```

- Never render an id or a code by itself. `Named` falls back to the short reference when nobody may tell the name.
- A new page gets `intro.<id>` and `steps.<id>` (three short steps) in `messages/*/guide.json`, where `<id>` is its id in `nav.ts`.
- A long form that fills a page calls `useUnsavedGuard(dirty)` from `shared/ui/unsaved.ts`; `Adding` already does.
- A page of one record needs nothing for tasks: the frame shows "You are working on this" with "Hand in the work" when a task of the reader points at a record in the address.
- A list whose rows come and go uses `Sliding` from `shared/ui/sliding.tsx`.
- Speed: something most visits never open (a form behind a button, a map) loads with `next/dynamic`, as `quick-contact.tsx` does. `tests/e2e/budget.spec.ts` weighs every page.
- Pictures: `Art`, `Photo`, `Avatar` from `shared/ui/picture.tsx`. When to use which: `docs/brand/identity.md`, "Pictures".

## 11 The sample company: `mocks/demo/`

What `pnpm dev` shows. `world/` holds the records, tied to `world/stories.ts` (one line per car and what happened to it), `access.ts` the permissions, `directory.ts` the names. A list or a single record needs no handler: `api.ts` serves every table in `db` by its address, with the reader's permissions. Add a handler there only for a command that changes something or an answer made of several records.

Text a person reads is `say('English', 'العربية')`. Times are `ago(minutes)`, `ahead(minutes)` or `clock(day, hour)`, so the day never gets old.
