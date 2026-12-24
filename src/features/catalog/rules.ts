import type { Lookup } from './api';

/** Both languages are required before an option can be saved (R-21: old records keep the labels they had). */
export const hasBothLabels = (v: { label_en: string; label_ar: string }) =>
  !!v.label_en.trim() && !!v.label_ar.trim();

export const familiesOf = (options: Lookup[]) => {
  const counts = new Map<string, number>();
  for (const o of options) counts.set(o.family, (counts.get(o.family) ?? 0) + 1);
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([family, count]) => ({ family, count }));
};

export interface TreeNode {
  option: Lookup;
  depth: number;
}

/** Children directly under their parent, parents in code order. An option whose parent is missing is shown at the top. */
export function tree(options: Lookup[]): TreeNode[] {
  const byParent = new Map<string | undefined, Lookup[]>();
  const known = new Set(options.map((o) => o.id));
  for (const o of options) {
    const key = o.parent && known.has(o.parent) ? o.parent : undefined;
    byParent.set(key, [...(byParent.get(key) ?? []), o]);
  }
  const walk = (parent: string | undefined, depth: number): TreeNode[] =>
    (byParent.get(parent) ?? [])
      .sort((a, b) => a.code.localeCompare(b.code))
      .flatMap((option) => [{ option, depth }, ...walk(option.id, depth + 1)]);
  return walk(undefined, 0);
}
