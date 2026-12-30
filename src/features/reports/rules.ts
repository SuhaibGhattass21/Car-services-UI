export const reportKeys = [
  'funnel',
  'response',
  'operations',
  'backlog',
  'quotations',
  'quality',
  'callbacks',
  'satisfaction',
  'finance',
  'payables',
  'profitability',
  'workforce',
  'accountant',
] as const;
export type ReportKey = (typeof reportKeys)[number];

/** Reports that carry cost, margin or what is owed: Finance's own, and the Executive's (R-11). Everyone else gets the others. */
const money: ReportKey[] = ['finance', 'payables', 'profitability', 'accountant'];
export const mayRead = (key: ReportKey, roles: string[]) =>
  roles.includes('Executive') ||
  (money.includes(key) ? roles.includes('Finance') : roles.includes('Manager') || roles.includes('Finance'));
export const visibleReports = (roles: string[]) => reportKeys.filter((k) => mayRead(k, roles));

/** An Executive who is nothing else gets the numbers and no way into the records behind them (G-09). */
export const mayDrill = (roles: string[]) => roles.some((r) => r === 'Manager' || r === 'Finance');
export const isReportKey = (k: string): k is ReportKey => (reportKeys as readonly string[]).includes(k);

/** A zero count has no rate: the figure is not shown, only the words saying there is none. */
export const noRate = (m: { count?: number | null }) => m.count === 0;
/** A period that has not ended is still open: its figures can change (R-24). */
export const provisional = (period: { ends: string }, today: string) => period.ends >= today;

/** Manager's evaluation and measured output are told apart by the group the server gives. */
export const isEvaluation = (m: { group?: string | null }) => m.group === 'evaluation';

export function groups<M extends { group?: string | null }>(metrics: M[]) {
  const out = new Map<string, M[]>();
  for (const m of metrics) out.set(m.group ?? '', [...(out.get(m.group ?? '') ?? []), m]);
  return [...out].map(([group, rows]) => ({ group, rows }));
}

/** The value a metric shows: the quantity, or the signed amount for money. Amounts stay in minor units until displayed. */
export const valueOf = (m: { value?: number | null; signed_amount?: number | null }) =>
  m.value ?? m.signed_amount ?? null;

/** The default window: the last 30 whole days to today, as plain dates. */
export function lastDays(today: string, days = 30) {
  const end = new Date(`${today}T00:00:00Z`);
  const start = new Date(end.getTime() - days * 86_400_000);
  return { starts: start.toISOString().slice(0, 10), ends: today };
}

/** What the session keeps of an export: its id and what it asked for. Never a link, never file contents. */
export interface Asked {
  id: string;
  report: string;
  format: 'pdf' | 'xlsx';
  filters: { starts: string; ends: string } & Record<string, string>;
}
export const keep = (list: Asked[], one: Asked) => [one, ...list.filter((a) => a.id !== one.id)].slice(0, 50);
export const stillWorking = (state: string) => state === 'queued' || state === 'running';
/** A file can be downloaded while it is ready; an expired one can only be asked for again. */
export const canDownload = (job: { state: string; asset?: string | null }) =>
  job.state === 'ready' && !!job.asset;
export const canAskAgain = (job: { state: string }) => job.state === 'expired' || job.state === 'failed';
export const filtersOf = (w: { starts: string; ends: string; department?: string | null }) => ({
  starts: w.starts,
  ends: w.ends,
  ...(w.department ? { department: w.department } : {}),
});
