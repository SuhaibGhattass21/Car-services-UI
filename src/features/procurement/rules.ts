/** Procurement writes the directory; Operations reads it. Finance reads terms only. */
export const mayWrite = (roles: string[]) => roles.includes('Proc');
export const mayReadCommercial = (roles: string[]) => roles.includes('Finance') || roles.includes('Proc');

/** Capabilities arrive as free JSON (a list of words or of {name} objects). Show whatever words they hold. */
export function capabilitiesOf(value: unknown): string[] {
  if (Array.isArray(value))
    return value.flatMap((v) =>
      typeof v === 'string'
        ? [v]
        : v && typeof v === 'object' && 'name' in v
          ? [String((v as { name: unknown }).name)]
          : [],
    );
  if (value && typeof value === 'object') return Object.keys(value as object);
  return [];
}

export const kinds = ['workshop', 'supplier', 'tow'] as const;
export const byKind = <P extends { kind: string }>(items: P[]) =>
  kinds.map((k) => ({ kind: k, items: items.filter((p) => p.kind === k) })).filter((g) => g.items.length > 0);
