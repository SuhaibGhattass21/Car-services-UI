import type { QueryClient } from '@tanstack/react-query';
import { signInUrl } from '@/shared/lib/redirect';

/** Pages for people who are not signed in, and the component gallery. A 401 there changes nothing. */
const signedOut = ['/sign-in', '/activate', '/recover', '/reset', '/identity'];

const leaving = new WeakSet<QueryClient>();

/** The person is signing out: from here on a refused background read is expected, not a lost session. */
export const startLeaving = (client: QueryClient) => void leaving.add(client);

/** The sign-in page calls this: nothing that the last person could see stays in memory. */
export function forgetPerson(client: QueryClient) {
  leaving.delete(client);
  client.removeQueries({ type: 'inactive' });
}

/**
 * A 401 anywhere means the session is gone. Drop everything held for the old person (the cache holds records
 * they could see) and go to sign-in, remembering where they were. The hard navigation drops the rest: a query that is
 * still on the screen is left alone here, because removing it makes it ask, and be refused, again and again.
 */
export function handleUnauthorized(
  client: QueryClient,
  here: { path: string; go: (url: string) => void } = {
    path: `${globalThis.location?.pathname ?? '/'}${globalThis.location?.search ?? ''}`,
    go: (url) => globalThis.location.assign(url),
  },
) {
  if (leaving.has(client) || signedOut.some((p) => here.path.startsWith(p))) return;
  client.removeQueries({ type: 'inactive' });
  here.go(signInUrl(here.path));
}
