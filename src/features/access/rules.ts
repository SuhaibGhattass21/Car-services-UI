import type { GrantRule } from './api';

/** "POST /tasks/{id}/claim" belongs to the module "tasks". An operation we cannot read goes to "other". */
export const moduleOf = (operation: string) =>
  operation.trim().split(/\s+/).at(-1)?.split('/').filter(Boolean)[0]?.replace(/[{}]/g, '') || 'other';

export function groupByModule(rules: GrantRule[]) {
  const groups = new Map<string, GrantRule[]>();
  for (const r of rules) groups.set(moduleOf(r.operation), [...(groups.get(moduleOf(r.operation)) ?? []), r]);
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([module, items]) => ({
      module,
      items: items.sort((a, b) => a.operation.localeCompare(b.operation)),
    }));
}

/** What changes if the role's grant set becomes `next`. This is exactly what the dialog shows and what is sent. */
export function grantChange(current: string[], next: string[]) {
  const have = new Set(current);
  const want = new Set(next);
  return {
    added: next.filter((id) => !have.has(id)),
    removed: current.filter((id) => !want.has(id)),
  };
}

/** A period (instants, end optional) is active only between its start and its end. Outside it the grant does nothing. */
export const activeAt = (period: { starts: string; ends?: string | null }, now: number) =>
  now >= Date.parse(period.starts) && (!period.ends || now < Date.parse(period.ends));
