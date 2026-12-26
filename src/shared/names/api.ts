import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import type { DirectoryEntry } from '@/shared/api/proposed';

// Every id asked for in the same moment travels in one request, so a table of fifty rows costs one call.
const MOST = 50;
type Answer = (entry: DirectoryEntry | null) => void;
let waiting = new Map<string, Answer[]>();

async function flush() {
  const batch = [...waiting];
  waiting = new Map();
  for (let i = 0; i < batch.length; i += MOST) {
    const part = batch.slice(i, i + MOST);
    const answer = await unwrap(
      api.GET('/directory', { params: { query: { ids: part.map(([id]) => id).join(',') } } }),
    ).catch(() => ({ items: [] as DirectoryEntry[] }));
    // An id the server leaves out is one this person may not read, or a record without a name.
    part.forEach(([id, asks]) => asks.forEach((done) => done(answer.items.find((e) => e.id === id) ?? null)));
  }
}

const load = (id: string) =>
  new Promise<DirectoryEntry | null>((done) => {
    if (!waiting.size) setTimeout(() => void flush(), 10);
    waiting.set(id, [...(waiting.get(id) ?? []), done]);
  });

/** Any record by id, in words. Proposed: docs/contract/proposed.md P-09. */
export const nameQuery = (id: string) =>
  queryOptions({
    queryKey: ['names', id] as const,
    queryFn: () => load(id),
    staleTime: 5 * 60_000,
    retry: false,
  });
