/** Only a path on this site may be a `next` address. Anything that could leave the site becomes the fallback. */
export function safeNext(next: string | null | undefined, fallback = '/') {
  if (!next || !next.startsWith('/')) return fallback;
  // "//host", "/\host" and anything with a control character are read by browsers as another site.
  if (next.startsWith('//') || next.startsWith('/\\') || /[\u0000-\u001f\\]/.test(next)) return fallback;
  return next;
}

export const signInUrl = (from: string) => `/sign-in?next=${encodeURIComponent(safeNext(from))}`;
