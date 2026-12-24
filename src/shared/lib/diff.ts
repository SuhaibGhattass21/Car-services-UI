export interface Change {
  path: string;
  before: unknown;
  now: unknown;
}

const flat = (v: unknown, path = ''): [string, unknown][] =>
  v !== null && typeof v === 'object' && !Array.isArray(v)
    ? Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => flat(x, path ? `${path}.${k}` : k))
    : [[path, v]];

/** Every value that differs between two policy revisions, by path. A key on one side only counts as a change. */
export function diffValues(before: unknown, now: unknown): Change[] {
  const a = new Map(flat(before));
  const b = new Map(flat(now));
  return [...new Set([...a.keys(), ...b.keys()])]
    .filter((path) => JSON.stringify(a.get(path)) !== JSON.stringify(b.get(path)))
    .sort()
    .map((path) => ({ path, before: a.get(path), now: b.get(path) }));
}
