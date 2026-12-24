import { useEffect, useRef, useState } from 'react';

/**
 * A single-use token arrives in the link's fragment (`#invitation=…`). Read it once, then take it out of the
 * address bar and the history entry, so it is never sent, logged or shared by accident (R-23).
 * `undefined` until the page has mounted, `null` when there is no token.
 */
export function useFragmentToken(name: string) {
  const read = useRef<string | null | undefined>(undefined);
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    // Strict mode runs effects twice; the first run removes the fragment, so remember what it saw.
    if (read.current === undefined) {
      read.current = new URLSearchParams(location.hash.slice(1)).get(name);
      history.replaceState(history.state, '', location.pathname + location.search);
    }
    setToken(read.current);
  }, [name]);
  return token;
}
