import type { QueryClient } from '@tanstack/react-query';
import { signInUrl } from '@/shared/lib/redirect';

/**
 * A 401 anywhere means the session is gone. Drop everything held for the old person (the cache holds records
 * they could see) and go to sign-in, remembering where they were. A hard navigation also drops component state.
 */
export function handleUnauthorized(
  client: QueryClient,
  here: { path: string; go: (url: string) => void } = {
    path: `${globalThis.location?.pathname ?? '/'}${globalThis.location?.search ?? ''}`,
    go: (url) => globalThis.location.assign(url),
  },
) {
  if (
    here.path.startsWith('/sign-in') ||
    here.path.startsWith('/activate') ||
    here.path.startsWith('/recover')
  )
    return;
  client.clear();
  here.go(signInUrl(here.path));
}
