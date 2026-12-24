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

export interface RuleStep {
  code: string;
  department?: string;
  predecessors: string[];
  approvals?: unknown;
}

/**
 * Workflow rules are JSON: `{ "steps": [{ "code", "department", "predecessors": [], "approvals" }] }`.
 * (The contract names these four parts; the exact shape is backend-questions Q22.) Returns the steps or what is wrong.
 */
export function parseRules(
  text: string,
):
  | { ok: true; value: unknown; steps: RuleStep[] }
  | { ok: false; error: 'json' | 'shape' | 'unknown_step' | 'duplicate' } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, error: 'json' };
  }
  const raw = (value as { steps?: unknown } | null)?.steps;
  if (value === null || typeof value !== 'object') return { ok: false, error: 'shape' };
  if (raw === undefined) return { ok: true, value, steps: [] };
  if (!Array.isArray(raw)) return { ok: false, error: 'shape' };
  const steps: RuleStep[] = [];
  for (const s of raw as Record<string, unknown>[]) {
    if (!s || typeof s.code !== 'string' || !s.code) return { ok: false, error: 'shape' };
    const pre = s.predecessors ?? [];
    if (!Array.isArray(pre) || pre.some((p) => typeof p !== 'string')) return { ok: false, error: 'shape' };
    steps.push({
      code: s.code,
      department: typeof s.department === 'string' ? s.department : undefined,
      predecessors: pre as string[],
      approvals: s.approvals,
    });
  }
  if (new Set(steps.map((s) => s.code)).size !== steps.length) return { ok: false, error: 'duplicate' };
  const codes = new Set(steps.map((s) => s.code));
  if (steps.some((s) => s.predecessors.some((p) => !codes.has(p))))
    return { ok: false, error: 'unknown_step' };
  return { ok: true, value, steps };
}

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

export const pricingFields = [
  'fixed_minor',
  'minimum_minor',
  'rate',
  'eligible_components',
  'rounding_method',
] as const;

export type Gap = 'workflow' | 'intake' | 'diagnosis' | 'qc' | 'pricing' | 'eligibility';
export interface Readiness {
  gap: Gap;
  ok: boolean;
}

interface Links {
  workflow?: string;
  intake?: string;
  diagnosis?: string;
  qc?: string;
  pricing?: string;
}

/**
 * What still blocks activation, read from the states the server already holds: each linked template is published,
 * the pricing policy is approved, and at least one vehicle is eligible. The server checks again at activation.
 */
export function readiness(
  service: Links,
  templates: { id: string; state: string }[],
  policies: { id: string; state: string }[],
  eligibilities: number,
): Readiness[] {
  const published = (id?: string) => !!id && templates.find((t) => t.id === id)?.state === 'published';
  return [
    { gap: 'workflow', ok: published(service.workflow) },
    { gap: 'intake', ok: published(service.intake) },
    // The diagnosis form is optional: no link means nothing to wait for.
    { gap: 'diagnosis', ok: !service.diagnosis || published(service.diagnosis) },
    { gap: 'qc', ok: published(service.qc) },
    {
      gap: 'pricing',
      ok: !!service.pricing && policies.find((p) => p.id === service.pricing)?.state === 'approved',
    },
    { gap: 'eligibility', ok: eligibilities > 0 },
  ];
}
export const isReady = (r: Readiness[]) => r.every((x) => x.ok);
