import type { Leg, LegEvent } from './api';

/** The one event that moves a leg on, and whether it may also be cancelled. A leg cannot depart before it is authorised. */
const next: Record<Leg['state'], { go?: LegEvent; cancel: boolean }> = {
  planned: { go: 'authorize', cancel: true },
  authorized: { go: 'depart', cancel: true },
  moving: { go: 'arrive', cancel: false },
  arrived: { go: 'complete', cancel: false },
  completed: { cancel: false },
  cancelled: { cancel: false },
};
export const legEvents = (state: Leg['state']): LegEvent[] => {
  const n = next[state];
  return [...(n.go ? [n.go] : []), ...(n.cancel ? (['cancel'] as const) : [])];
};

export const legOrder = <L extends { planned: string }>(legs: L[]) =>
  [...legs].sort((a, b) => a.planned.localeCompare(b.planned));

/** The leg under way, if any: the only one the light runs along. */
export const underWay = <L extends { state: string }>(legs: L[]) => legs.find((l) => l.state === 'moving');

export const mayChange = (roles: string[]) => roles.includes('Ops');

/** What a seal still needs: a pin with its capture time, or a documented exception in its place. The server judges freshness. */
export const sealNeeds = (
  h: { pin_at?: string | null; exception?: string | null },
  typed: { pin_at?: string | null; exception?: string },
) => (!(h.pin_at || typed.pin_at) && !(h.exception || typed.exception?.trim()) ? ('pin' as const) : null);

export type SeatState = 'waiting' | 'signed' | 'invalid';

/** A signature confirms one digest. If the packet's digest has changed since, it no longer counts (R-15). */
export const signatureState = (s: { digest: string }, digest: string | undefined): SeatState =>
  !digest || s.digest === digest ? 'signed' : 'invalid';

/** The two seats of a sealed handover: the customer (or their representative) and the field employee. */
export function seats(signatures: { capacity: string; digest: string }[], digest: string | undefined) {
  const of = (caps: string[]): SeatState => {
    const mine = signatures.filter((s) => caps.includes(s.capacity));
    if (mine.length === 0) return 'waiting';
    return mine.some((s) => signatureState(s, digest) === 'signed') ? 'signed' : 'invalid';
  };
  return { customer: of(['customer', 'representative']), field: of(['field', 'custodian']) };
}

/** The first characters of the digest, for the stamp. */
export const stampOf = (digest: string | undefined) => (digest ? digest.slice(0, 8) : '');
export const sealed = (state: string) => state !== 'draft';

const fields = ['exterior', 'interior', 'damage', 'belongings', 'keys', 'mileage', 'fuel_pct'] as const;
export type CompareField = (typeof fields)[number];

/** Section by section: what the car was like before, what it is like now, and whether they differ. */
export function compare(
  before: Partial<Record<CompareField, string | number | null | undefined>> | undefined,
  now: Partial<Record<CompareField, string | number | null | undefined>>,
) {
  return fields.map((f) => {
    const a = before?.[f] ?? null;
    const b = now[f] ?? null;
    return { field: f, before: a, now: b, changed: a !== b };
  });
}

/** The last verified packet captured before this one. */
export const previousOf = <H extends { id: string; captured: string }>(
  current: { id: string; captured: string },
  verified: H[],
) =>
  [...verified]
    .filter((h) => h.id !== current.id && h.captured < current.captured)
    .sort((a, b) => b.captured.localeCompare(a.captured))[0];

/** Approving with a missing signature needs a documented exception with two approvers (R-05); the server decides. */
export const verifyNeeds = (s: { customer: string; field: string }, exception: string) =>
  (s.customer !== 'signed' || s.field !== 'signed') && !exception.trim() ? ('exception' as const) : null;
