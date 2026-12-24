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
