import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { server } from '@/mocks/server';
import { api, unwrap } from './client';
import type { ApiProblem } from './problem';
import { ifMatch, useCommand } from './use-command';

const id = '7a1f0e5c-0000-4000-8000-000000000001';
const url = '*/api/v1/requests/:id/decide';

function setup() {
  const client = new QueryClient();
  const refetch = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    () =>
      useCommand(
        (input: { decision: 'accept' | 'decline'; reason: string }, headers) =>
          unwrap(
            api.POST('/requests/{id}/decide', {
              params: { path: { id }, header: { ...headers, ...ifMatch(3) } },
              body: input,
            }),
          ),
        { refresh: [['requests']] },
      ),
    { wrapper },
  );
  return { hook, refetch };
}

test('reuses the key for the same attempt, sends If-Match, and rotates after success', async () => {
  const seen: (string | null)[] = [];
  let calls = 0;
  server.use(
    http.post(url, ({ request }) => {
      seen.push(request.headers.get('Idempotency-Key'));
      expect(request.headers.get('If-Match')).toBe('"3"');
      if (++calls === 1) return HttpResponse.json({ code: 'temporary', message: 'x' }, { status: 503 });
      return HttpResponse.json({ id, version: 4, correlation: id });
    }),
  );
  const { hook, refetch } = setup();
  const input = { decision: 'accept', reason: 'ok' } as const;

  await act(() => hook.result.current.mutateAsync(input).catch(() => undefined));
  expect(refetch).not.toHaveBeenCalled();
  await act(() => hook.result.current.mutateAsync(input));
  await act(() => hook.result.current.mutateAsync(input));

  expect(seen[0]).toBe(seen[1]);
  expect(seen[2]).not.toBe(seen[1]);
  expect(refetch).toHaveBeenCalledWith({ queryKey: ['requests'] });
});

test('a stale version refreshes the record and is never resubmitted', async () => {
  let calls = 0;
  server.use(
    http.post(url, () => {
      calls++;
      return HttpResponse.json({ code: 'stale_version', message: 'x', current_version: 5 }, { status: 412 });
    }),
  );
  const { hook, refetch } = setup();
  act(() => hook.result.current.mutate({ decision: 'decline', reason: 'x' }));
  await waitFor(() => expect(hook.result.current.isError).toBe(true));

  expect((hook.result.current.error as ApiProblem).isStale).toBe(true);
  expect(refetch).toHaveBeenCalledOnce();
  expect(calls).toBe(1);
});

test('a command without input still carries a key', async () => {
  let key: string | null = null;
  server.use(
    http.post('*/api/v1/tasks/:id/claim', ({ request }) => {
      key = request.headers.get('Idempotency-Key');
      return HttpResponse.json({ id, version: 2, correlation: id });
    }),
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  );
  const hook = renderHook(
    () =>
      useCommand(
        (_: void, headers) =>
          unwrap(
            api.POST('/tasks/{id}/claim', {
              params: { path: { id }, header: { ...headers, ...ifMatch(1) } },
            }),
          ),
        { refresh: [] },
      ),
    { wrapper },
  );
  await act(() => hook.result.current.mutateAsync());
  expect(key).toMatch(/^[0-9a-f-]{36}$/);
});
