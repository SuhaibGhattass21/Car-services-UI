// Readings of where something is. The server says how fresh each one is; the portal only keeps the newest it has seen.
export type Freshness = 'live' | 'stale' | 'unavailable';

export interface Reading {
  subject: string;
  lat?: number;
  lon?: number;
  captured?: string;
  status: Freshness;
}

export const hasPosition = (r: Reading): r is Reading & { lat: number; lon: number } =>
  r.lat !== undefined && r.lon !== undefined;

/**
 * An older reading never replaces a newer one (a slow poll must not move a mark back). A reading with no capture
 * time ("unavailable") keeps the last known position but takes the new status.
 */
export function newest(prev: Reading | undefined, next: Reading): Reading {
  if (!prev) return next;
  if (!next.captured) return { ...prev, status: next.status };
  if (prev.captured && next.captured < prev.captured) return prev;
  return next;
}

export function merge(known: Map<string, Reading>, incoming: Reading[]): Map<string, Reading> {
  const out = new Map(known);
  for (const r of incoming) out.set(r.subject, newest(out.get(r.subject), r));
  return out;
}
